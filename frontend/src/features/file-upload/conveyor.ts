import gsap from 'gsap'
import { gulp, liftTile, makeDashEmitter, spitBack } from './choreography'
import { formatSent } from './files'
import { LIFT, TILE_H, liquidY, stackSpot } from './layout'
import type { ItemStatus } from './useUploadQueue'

/**
 * The per-frame half of the animation. Each file's tile is a progress bar you can see: while its
 * bytes go up, the tile slides into the cloud by exactly that fraction, the liquid rises, light
 * dashes leave the mouth and the row's percent counts. Nothing moves unless bytes move: a stalled
 * upload is a stalled tile. Visual progress follows real progress with light smoothing and a
 * speed cap, so a fast upload still reads as a deliberate feed.
 *
 * Tiles go up in order, one at a time. State never waits for this: the queue marks a file done
 * when the server says so; the row only *shows* the tick when its tile has gone in.
 */

type Phase = 'hidden' | 'stack' | 'lifting' | 'feeding' | 'gulped' | 'spitting' | 'parked'

interface VisualTile {
  id: string
  el: HTMLElement
  phase: Phase
  dp: number
  emitted: number
  anim?: gsap.core.Animation
}

export interface ConveyorHooks {
  status(id: string): ItemStatus | undefined
  progress(id: string): number
  size(id: string): number
  /** Ids of every file in the batch that should end up in the cloud (rejected ones excluded). */
  batch(): string[]
  onActive(id: string | null): void
  onGulped(id: string): void
  onSpat(id: string): void
  onAllGulped(): void
}

const MAX_SPEED = 2.3 // tiles per second
const SMOOTH = 0.055 // seconds (time constant)
const DASH_EVERY = 0.045

export class Conveyor {
  private tiles = new Map<string, VisualTile>()
  private active: VisualTile | null = null
  private fill = 0
  private amp = 0
  private wavePhase = 0
  private seam = 0
  private allFired = false
  /** Page-clock seconds; after a spit the mouth stays clear until busyUntil. */
  private clock = 0
  private busyUntil = 0
  private lastPct = new Map<string, string>()
  private emitDash: () => void
  private els: {
    liquid: SVGPathElement | null
    line: SVGPathElement | null
    band: SVGPathElement | null
    above: SVGRectElement | null
    below: SVGRectElement | null
    seam: HTMLElement | null
  }

  private root: HTMLElement
  private well: HTMLElement
  private hooks: ConveyorHooks
  private opts: { reduce: boolean; particles: boolean }

  constructor(root: HTMLElement, well: HTMLElement, hooks: ConveyorHooks, opts: { reduce: boolean; particles: boolean }) {
    this.root = root
    this.well = well
    this.hooks = hooks
    this.opts = opts
    this.emitDash = makeDashEmitter(well)
    this.els = {
      liquid: well.querySelector('[data-part="liquid-body"]'),
      line: well.querySelector('[data-part="liquid-line"]'),
      band: well.querySelector('[data-part="liquid-band"]'),
      above: well.querySelector('[data-part="glyph-above"]'),
      below: well.querySelector('[data-part="glyph-below"]'),
      seam: well.querySelector('[data-part="seam"]'),
    }
    gsap.ticker.add(this.tick)
  }

  destroy() {
    gsap.ticker.remove(this.tick)
    this.tiles.forEach((t) => t.anim?.kill())
  }

  /** A tile has landed on the tray (or a new file joined): it now waits in the stack. */
  place(id: string, slot: number) {
    const el = this.well.querySelector<HTMLElement>(`[data-tile="${id}"]`)
    if (!el) return
    const s = stackSpot(slot)
    gsap.set(el, { x: s.x, y: s.y, rotation: s.rotation, xPercent: -50, yPercent: -50, scale: 1, visibility: 'visible', zIndex: 4 - Math.min(slot, 3) })
    this.tiles.set(id, { id, el, phase: 'stack', dp: 0, emitted: 0 })
    this.allFired = false
  }

  remove(id: string) {
    const t = this.tiles.get(id)
    if (!t) return
    t.anim?.kill()
    if (this.active === t) {
      this.active = null
      this.hooks.onActive(null)
    }
    this.tiles.delete(id)
  }

  reset() {
    this.tiles.forEach((t) => t.anim?.kill())
    this.tiles.clear()
    this.active = null
    this.fill = 0
    this.amp = 0
    this.wavePhase = 0
    this.seam = 0
    this.allFired = false
    this.busyUntil = 0
    this.lastPct.clear()
    this.drawLiquid(0)
  }

  /** Slosh the liquid (gulp, spit). */
  private kick(a: number) {
    this.amp = Math.min(6, this.amp + a)
  }

  private tick = (_time: number, deltaMs: number) => {
    const dt = Math.min(deltaMs / 1000, 0.05)
    if (dt <= 0) return
    const { hooks } = this
    this.clock += dt

    // 1. pick the next tile to go up: the first one, in batch order, whose upload has started
    //    (not while a spat-out tile is still dropping out of the mouth)
    if (!this.active && this.clock >= this.busyUntil) {
      for (const id of hooks.batch()) {
        const t = this.tiles.get(id)
        const s = hooks.status(id)
        if (t?.phase === 'gulped') continue
        if (!t || t.phase === 'hidden') {
          if (s === 'uploading' || s === 'done') break // keep the order: wait for it to land
          continue
        }
        if ((t.phase === 'stack' || t.phase === 'parked') && (s === 'uploading' || s === 'done')) {
          this.lift(t)
          break
        }
      }
    }

    // 2. feed the active tile by its real progress
    let speed = 0
    const a = this.active
    if (a && a.phase === 'feeding') {
      const s = hooks.status(a.id)
      if (s === 'failed') {
        this.spit(a)
      } else {
        const target = s === 'done' ? 1 : hooks.progress(a.id)
        let step = (target - a.dp) * (1 - Math.exp(-dt / SMOOTH))
        step = Math.max(0, Math.min(step, MAX_SPEED * dt))
        if (s === 'done' && target - (a.dp + step) < 0.004) step = 1 - a.dp
        a.dp += step
        speed = step / dt
        gsap.set(a.el, { y: LIFT.y - a.dp * TILE_H })
        if (!this.opts.reduce) {
          while (a.dp - a.emitted >= DASH_EVERY) {
            a.emitted += DASH_EVERY
            if (a.dp < 0.985) this.emitDash()
          }
        }
        this.writeRow(a)
        if (a.dp >= 1 && s === 'done') this.swallow(a)
      }
    }

    // a spat-out file's row wash recedes with the liquid
    this.tiles.forEach((t) => {
      if (t.phase === 'spitting') this.writeRow(t)
    })

    // 3. liquid level = files in + the fraction of the one going in
    const batch = hooks.batch()
    const total = Math.max(1, batch.length)
    let moving = 0
    let inCount = 0
    batch.forEach((id) => {
      const t = this.tiles.get(id)
      if (!t) return
      if (t.phase === 'gulped') inCount++
      else if (t.phase === 'feeding' || t.phase === 'spitting') moving += t.dp
    })
    const fill = Math.min(1, (inCount + moving) / total)
    const vel = (fill - this.fill) / dt
    this.fill = fill
    const ampTarget = this.opts.reduce ? 0 : Math.min(4.5, Math.abs(vel) * 9)
    this.amp += (ampTarget - this.amp) * (1 - Math.exp(-dt / (ampTarget > this.amp ? 0.12 : 0.45)))
    this.wavePhase += Math.abs(vel) * dt * 26 + this.amp * dt * 2.6
    this.drawLiquid(fill)

    // 4. seam glow at the mouth while bytes flow
    const seamTarget = Math.min(1, speed * 0.9)
    this.seam += (seamTarget - this.seam) * (1 - Math.exp(-dt / (seamTarget > this.seam ? 0.08 : 0.22)))
    if (this.els.seam) this.els.seam.style.opacity = this.seam.toFixed(3)

    // 5. overall progress → status pill
    const pct = `${Math.round(fill * 100)}%`
    this.root.style.setProperty('--total', fill.toFixed(4))
    // written every frame: the pill re-creates this label when its mode changes
    this.root.querySelectorAll('[data-part="pill-pct"]').forEach((n) => {
      if (n.textContent !== pct) n.textContent = pct
    })

    // 6. everything is in
    if (!this.allFired && batch.length && batch.every((id) => this.tiles.get(id)?.phase === 'gulped')) {
      this.allFired = true
      hooks.onAllGulped()
    }
  }

  private lift(t: VisualTile) {
    this.active = t
    t.phase = 'lifting'
    t.dp = 0
    t.emitted = 0
    gsap.set(t.el, { zIndex: 5 })
    this.hooks.onActive(t.id)
    const anyIn = [...this.tiles.values()].some((x) => x.phase === 'gulped')
    t.anim?.kill()
    t.anim = liftTile(t.el, anyIn || this.opts.reduce)
    t.anim.eventCallback('onComplete', () => {
      if (t.phase === 'lifting') t.phase = 'feeding'
    })
  }

  private swallow(t: VisualTile) {
    t.phase = 'gulped'
    gsap.set(t.el, { visibility: 'hidden' })
    this.active = null
    this.writeRow(t)
    this.hooks.onGulped(t.id)
    if (!this.opts.reduce) {
      gulp(this.root)
      this.kick(3.2)
    }
  }

  private spit(t: VisualTile) {
    t.phase = 'spitting'
    this.active = null
    this.hooks.onActive(null)
    this.hooks.onSpat(t.id)
    t.anim?.kill()
    const tl = spitBack(this.root, t.el)
    tl.to(t, { dp: 0, duration: 0.6, ease: 'power2.inOut' }, 0.1)
    tl.call(() => {
      if (t.phase === 'spitting') t.phase = 'parked'
    })
    t.anim = tl
    this.busyUntil = this.clock + 0.62
    this.kick(2.4)
  }

  private writeRow(t: VisualTile) {
    const row = this.root.querySelector<HTMLElement>(`[data-row="${t.id}"]`)
    if (!row) return
    row.style.setProperty('--p', t.dp.toFixed(4))
    const pct = `${Math.round(t.dp * 100)}%`
    if (this.lastPct.get(t.id) === pct) return
    this.lastPct.set(t.id, pct)
    const p = row.querySelector(`[data-row-pct="${t.id}"]`)
    if (p) p.textContent = pct
    const m = row.querySelector(`[data-row-meta="${t.id}"]`)
    if (m) m.textContent = formatSent(t.dp, this.hooks.size(t.id))
  }

  private drawLiquid(fill: number) {
    const y = liquidY(fill)
    const { liquid, line, band, above, below } = this.els
    const pts: string[] = []
    const n = 14
    for (let i = 0; i <= n; i++) {
      const x = -6 + (182 * i) / n
      const yy = y + this.amp * Math.sin(i * 0.78 + this.wavePhase) * (0.6 + 0.4 * Math.sin((i / n) * Math.PI))
      pts.push(`${x.toFixed(1)} ${yy.toFixed(2)}`)
    }
    const surface = `M${pts.join(' L')}`
    liquid?.setAttribute('d', `${surface} L176 130 L-6 130 Z`)
    line?.setAttribute('d', surface)
    const showSurface = fill > 0.002 && fill < 0.995
    line?.setAttribute('stroke-opacity', showSurface ? '0.7' : '0')
    band?.setAttribute('d', surface)
    band?.setAttribute('stroke-opacity', showSurface ? '0.24' : '0')
    above?.setAttribute('height', String(Math.max(0, y + 10)))
    below?.setAttribute('y', String(y))
  }
}
