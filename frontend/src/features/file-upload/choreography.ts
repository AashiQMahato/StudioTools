import gsap from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { createRandom } from './lib/random'
import { CLOUD_H, CLOUD_Y, LIFT, MOUTH_Y, PARKED, PROCESS_DY, PROCESS_SCALE } from './layout'

/**
 * The main sequence (about 6.9 s). Beats are set by the mock service’s fixed timings:
 *
 * 0.00–0.74  the cursor carries a fanned hand of three files in; over the well it wakes:
 *            dashes close into an accent ring, the floor tints, the cloud perks up, leans to the files
 * 0.74–1.30  drop: the fan closes and falls onto the tray, squashes, a ripple; rows unfold
 * 1.30–2.70  file 1 lifts, lines up under the cloud and slides IN (masked at the mouth) as its bytes
 *            go: seam glow, light dashes, liquid rises to ⅓, row % counts; gulp + row tick
 * 2.70–4.10  files 2 and 3, same move, faster (rhythm: lift, feed, gulp, tick)
 * 4.10–4.75  processing: tray sinks away, the full cloud glides to centre and grows, one light sweep
 * 4.75–5.75  completion: pop, liquid turns green, arrow retracts and a check draws, ripple + burst
 * 5.75–6.90  "All files uploaded", pill → Done (hold)
 *
 * The per-frame part (feeding, liquid, dashes) lives in conveyor.ts and follows real progress.
 */

gsap.registerPlugin(MotionPathPlugin)

const q = (root: ParentNode, s: string) => root.querySelector<HTMLElement>(s)
const qa = (root: ParentNode, s: string) => Array.from(root.querySelectorAll<HTMLElement>(s))

/** Cloud floor shadow after processing (it stays on the floor while the cloud grows). */
const cloudBottomAfter = CLOUD_Y + CLOUD_H / 2 + PROCESS_DY + (CLOUD_H / 2) * PROCESS_SCALE
const SHADOW_DY = cloudBottomAfter - (CLOUD_Y + CLOUD_H) + 2

/* ---- selection ---------------------------------------------------------------------------- */

/** Files are over the well: the dashed ring closes into an accent ring, the cloud perks up. */
export function wake(root: HTMLElement, on: boolean, reduce: boolean) {
  const tl = gsap.timeline()
  tl.to(root, { '--wake': on ? 1 : 0, duration: on ? 0.32 : 0.26, ease: 'power2.out' }, 0)
  const ring = q(root, '[data-part="ring"]')
  if (ring) tl.to(ring, { attr: { 'stroke-dasharray': on ? '16 0' : '7 7' }, duration: on ? 0.42 : 0.3, ease: 'power2.out' }, 0)
  if (reduce) return tl
  const lift = q(root, '[data-part="cloud-lift"]')
  const shadow = q(root, '[data-part="cloud-shadow"]')
  const glyph = q(root, '[data-part="glyph"]')
  if (lift) tl.to(lift, { y: on ? -8 : 0, duration: on ? 0.55 : 0.4, ease: on ? 'back.out(2.2)' : 'power2.out' }, 0)
  if (shadow) tl.to(shadow, { scale: on ? 0.84 : 1, opacity: on ? 0.65 : 1, duration: 0.45, ease: 'power2.out' }, 0)
  if (glyph && on) tl.to(glyph, { keyframes: { y: [0, -7, 1.5, 0], easeEach: 'sine.inOut' }, duration: 0.6 }, 0.06)
  return tl
}

/* ---- drop ------------------------------------------------------------------------------------ */

export interface LandTarget {
  el: HTMLElement
  x: number
  y: number
  rotation: number
  /** Size the tile settles at (the well's content scale). */
  scale?: number
  rejected?: boolean
}

/**
 * The carried fan closes and falls onto the tray. Bottom tiles touch down first; each squashes on
 * impact. A rejected file hits the tray, flashes red and is flung out of the well.
 * `onLanded` hands the tiles over to the tray (in the well's tile layer) at the exact same spots.
 */
export function landFan({ tiles, badge, reduce, onLanded, onImpact }: { tiles: LandTarget[]; badge?: HTMLElement | null; reduce: boolean; onLanded: () => void; onImpact: () => void }) {
  const tl = gsap.timeline()
  if (reduce) {
    tl.call(onImpact, [], 0)
    tl.call(onLanded, [], 0.01)
    return tl
  }
  const FALL = 0.36
  if (badge) tl.to(badge, { scale: 0, opacity: 0, duration: 0.2, ease: 'power2.in' }, 0)
  const n = tiles.length
  tiles.forEach((t, i) => {
    const at = (n - 1 - i) * 0.035
    tl.to(t.el, { x: t.x, rotation: t.rotation, duration: FALL, ease: 'power3.out' }, at)
    tl.to(t.el, { y: t.y, duration: FALL, ease: 'power2.in' }, at)
    const k = t.scale ?? 1
    tl.to(t.el, { scale: k, '--lift': 0, duration: FALL, ease: 'power2.in' }, at)
    tl.to(t.el, { keyframes: { scaleX: [k, k * 1.07, k * 0.98, k], scaleY: [k, k * 0.9, k * 1.03, k], easeEach: 'sine.inOut' }, duration: 0.3, transformOrigin: '50% 100%' }, at + FALL)
    if (t.rejected) {
      const tint = q(t.el, '[data-part="reject-tint"]')
      if (tint) tl.to(tint, { opacity: 1, duration: 0.12 }, at + FALL)
      // bounces off the tray and is flung out to the right
      tl.to(t.el, { keyframes: { y: [t.y, t.y - 46, t.y + 70], easeEach: 'power1.inOut' }, x: t.x + 170 * (t.scale ?? 1), rotation: 38, duration: 0.62, ease: 'none' }, at + FALL + 0.12)
      tl.to(t.el, { opacity: 0, duration: 0.25, ease: 'power1.in' }, at + FALL + 0.47)
    }
  })
  tl.call(onImpact, [], FALL)
  tl.call(onLanded, [], FALL + (n - 1) * 0.035 + 0.3)
  return tl
}

/** One soft ring on the well's floor where the files landed. */
export function floorRipple(root: HTMLElement) {
  const r = q(root, '[data-part="floor-ripple"]')
  const tray = q(root, '[data-part="tray"]')
  const tl = gsap.timeline()
  if (tray) tl.fromTo(tray, { opacity: 0, scaleX: 0.7 }, { opacity: 1, scaleX: 1, duration: 0.35, ease: 'power2.out', immediateRender: false }, 0)
  if (r) tl.fromTo(r, { scale: 0.5, opacity: 0.8 }, { scale: 1.9, opacity: 0, duration: 0.7, ease: 'power2.out', immediateRender: false }, 0)
  return tl
}

/* ---- uploading -------------------------------------------------------------------------------- */

/** A tile leaves the tray and lines up under the cloud, its top edge at the mouth. */
export function liftTile(el: HTMLElement, quick: boolean) {
  const d = quick ? 0.26 : 0.36
  const tl = gsap.timeline()
  tl.to(el, { x: LIFT.x, y: LIFT.y, rotation: 0, duration: d, ease: 'power3.out' }, 0)
  tl.to(el, { keyframes: { scale: [1, 1.05, 1], easeEach: 'sine.inOut' }, duration: d }, 0)
  tl.set(el, { zIndex: 5 }, 0)
  const alert = q(el, '[data-part="tile-alert"]')
  if (alert) tl.to(alert, { scale: 0, opacity: 0, duration: 0.2, ease: 'power2.in' }, 0)
  return tl
}

/** The cloud swallows the last edge of a file: squash from the base, overshoot, settle. */
export function gulp(root: HTMLElement) {
  const squash = q(root, '[data-part="cloud-squash"]')
  const tl = gsap.timeline()
  if (!squash) return tl
  tl.to(squash, { keyframes: { scaleX: [1, 1.06, 0.975, 1.01, 1], scaleY: [1, 0.91, 1.04, 0.99, 1], easeEach: 'sine.inOut' }, duration: 0.5, transformOrigin: '50% 100%' }, 0)
  return tl
}

/**
 * The connection drops: the cloud coughs the tile back out. It falls out of the mouth, lands to the
 * left of the tray, tilts and shakes, and wears a red alert badge.
 */
export function spitBack(root: HTMLElement, el: HTMLElement) {
  const squash = q(root, '[data-part="cloud-squash"]')
  const alert = q(el, '[data-part="tile-alert"]')
  const tl = gsap.timeline()
  if (squash) tl.to(squash, { keyframes: { scaleX: [1, 0.95, 1.04, 1], scaleY: [1, 1.07, 0.97, 1], y: [0, -3, 1, 0], easeEach: 'sine.inOut' }, duration: 0.42, transformOrigin: '50% 100%' }, 0)
  tl.to(el, { y: LIFT.y + 14, duration: 0.24, ease: 'power2.in' }, 0.04)
  tl.to(el, { x: PARKED.x, duration: 0.5, ease: 'power2.out' }, 0.26)
  tl.to(el, { keyframes: { y: [LIFT.y + 14, LIFT.y - 6, PARKED.y], easeEach: 'sine.inOut' }, duration: 0.5 }, 0.26)
  tl.to(el, { rotation: PARKED.rotation, duration: 0.5, ease: 'back.out(1.6)' }, 0.26)
  tl.to(el, { keyframes: { x: [PARKED.x, PARKED.x - 5, PARKED.x + 4, PARKED.x - 2.5, PARKED.x], easeEach: 'sine.inOut' }, duration: 0.36 }, 0.78)
  if (alert) tl.fromTo(alert, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(2.6)', immediateRender: false }, 0.7)
  tl.set(el, { zIndex: 1 }, 0.8)
  return tl
}

/** Light dashes: one per few percent of real progress, rising from the mouth into the cloud. */
export function makeDashEmitter(root: HTMLElement, seed = 7) {
  const dashes = qa(root, '[data-part="dash"]')
  const rnd = createRandom(seed)
  let n = 0
  return () => {
    if (!dashes.length) return
    const el = dashes[n++ % dashes.length]!
    // out of the mouth on either side of the glyph, fanning outwards into the cloud
    const side = n % 2 ? 1 : -1
    const x0 = LIFT.x + side * rnd.range(13, 27)
    const y0 = MOUTH_Y + rnd.range(4, 9)
    const x1 = x0 + side * rnd.range(5, 15)
    const y1 = MOUTH_Y - rnd.range(26, 44)
    const angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI + 90
    gsap.killTweensOf(el)
    gsap.fromTo(
      el,
      { x: x0, y: y0, rotation: angle, scaleY: 0.3, opacity: 0 },
      {
        keyframes: { x: [x0, x1], y: [y0, y1], scaleY: [0.3, 1, 0.5], opacity: [0, 1, 0] },
        duration: rnd.range(0.42, 0.56),
        ease: 'power2.out',
      },
    )
  }
}

/* ---- processing + completion ------------------------------------------------------------------ */

/** Every file is in: the tray sinks away, the full cloud glides to centre stage, one light sweep. */
export function processing(root: HTMLElement, reduce: boolean) {
  const tl = gsap.timeline()
  const tray = q(root, '[data-part="tray"]')
  const cloud = q(root, '[data-part="cloud"]')
  const shadow = q(root, '[data-part="cloud-shadow"]')
  const sweep = q(root, '[data-part="sweep"]')
  if (tray) tl.to(tray, { opacity: 0, scaleX: 0.6, duration: 0.35, ease: 'power2.in' }, 0)
  if (reduce) return tl
  if (cloud) tl.to(cloud, { y: PROCESS_DY, scale: PROCESS_SCALE, duration: 0.64, ease: 'power3.inOut' }, 0)
  if (shadow) tl.to(shadow, { y: SHADOW_DY, scale: 1.45, opacity: 1, duration: 0.64, ease: 'power3.inOut' }, 0)
  if (sweep) {
    tl.set(sweep, { visibility: 'visible', x: 0 }, 0.28)
    tl.to(sweep, { x: 320, duration: 0.85, ease: 'power2.inOut' }, 0.28)
    tl.set(sweep, { visibility: 'hidden' }, 1.13)
  }
  return tl
}

/** The payoff: pop, liquid turns green, the arrow retracts and a check draws, one ripple + burst. */
export function complete(root: HTMLElement, { particles, reduce }: { particles: boolean; reduce: boolean }) {
  const tl = gsap.timeline()
  const squash = q(root, '[data-part="cloud-squash"]')
  const arrows = qa(root, '[data-part="arrow"]')
  const checks = qa(root, '[data-part="check"]')
  tl.to(root, { '--ok': 1, duration: 0.55, ease: 'power2.inOut' }, 0)
  if (reduce) {
    tl.set(arrows, { strokeDashoffset: -1 }, 0)
    tl.set(checks, { strokeDashoffset: 0 }, 0)
    return tl
  }
  if (squash) tl.to(squash, { keyframes: { scaleX: [1, 1.09, 0.95, 1.02, 1], scaleY: [1, 0.87, 1.07, 0.985, 1], easeEach: 'sine.inOut' }, duration: 0.66, transformOrigin: '50% 100%' }, 0)
  tl.to(arrows, { strokeDashoffset: -1, duration: 0.16, ease: 'power2.in' }, 0.02)
  tl.to(checks, { strokeDashoffset: 0, duration: 0.62, ease: 'power2.out' }, 0.12)

  // ripples in the cloud's own silhouette
  const rings = qa(root, '[data-part="burst-ring"]')
  rings.forEach((r, i) =>
    tl.fromTo(
      r,
      { scale: PROCESS_SCALE * 1.02, opacity: 0.85 },
      { scale: PROCESS_SCALE * (1.42 + i * 0.22), opacity: 0, duration: 0.95, ease: 'power2.out', immediateRender: false },
      0.16 + i * 0.13,
    ),
  )
  tl.to(root, { '--glow': 0.85, duration: 0.25, ease: 'power2.out' }, 0.22)
  tl.to(root, { '--glow': 0, duration: 1.1, ease: 'power2.inOut' }, 0.55)

  qa(root, '[data-row]').forEach((row, i) => {
    if (row.dataset.view !== 'done') return
    tl.to(row, { '--flash': 1, duration: 0.16, ease: 'power2.out' }, 0.32 + i * 0.07)
    tl.to(row, { '--flash': 0, duration: 0.55, ease: 'power2.inOut' }, 0.5 + i * 0.07)
  })

  if (particles) {
    const sparks = qa(root, '[data-part="spark"]')
    const rnd = createRandom(23)
    sparks.forEach((el, i) => {
      const a = (i / sparks.length) * Math.PI * 2 + rnd.range(-0.2, 0.2)
      const d = rnd.range(92, 128)
      const sx = Math.cos(a) * d
      const sy = Math.sin(a) * d * 0.72
      tl.fromTo(
        el,
        { x: Math.cos(a) * 54, y: Math.sin(a) * 38, scale: 0, opacity: 1 },
        {
          keyframes: { x: [Math.cos(a) * 54, sx * 0.8, sx], y: [Math.sin(a) * 38, sy * 0.8, sy + 8], scale: [0, 1.2, 0.2], opacity: [1, 1, 0] },
          duration: rnd.range(0.62, 0.85),
          ease: 'power2.out',
          immediateRender: false,
        },
        0.26 + rnd.range(0, 0.06),
      )
    })
  }
  return tl
}

/** Put every animated part back to its resting state. */
export function restAll(root: HTMLElement) {
  gsap.set(root, { '--wake': 0, '--ok': 0, '--glow': 0, '--total': 0 })
  const set = (s: string, v: gsap.TweenVars) => {
    const els = qa(root, s)
    if (els.length) {
      gsap.killTweensOf(els)
      gsap.set(els, v)
    }
  }
  set('[data-part="ring"]', { attr: { 'stroke-dasharray': '7 7' } })
  set('[data-part="cloud"]', { x: 0, y: 0, scale: 1 })
  set('[data-part="cloud-lift"]', { x: 0, y: 0, rotation: 0 })
  set('[data-part="cloud-squash"]', { scaleX: 1, scaleY: 1, y: 0 })
  set('[data-part="cloud-shadow"]', { y: 0, scale: 1, opacity: 1 })
  set('[data-part="glyph"]', { y: 0 })
  set('[data-part="arrow"]', { strokeDashoffset: 0 })
  set('[data-part="check"]', { strokeDashoffset: 1 })
  set('[data-part="sweep"]', { visibility: 'hidden', x: 0 })
  set('[data-part="tray"]', { opacity: 0, scaleX: 1 })
  set('[data-part="dash"], [data-part="spark"], [data-part="burst-ring"], [data-part="floor-ripple"], [data-part="seam"]', { opacity: 0 })
}

/* ---- web: into the folder ------------------------------------------------------------------- */

/**
 * After the check (web page): each uploaded file pops out of the cloud's crown, arcs down and
 * lands on the first card of the folder strip, where its card appears and pushes the others along.
 * Points are in the page's own coordinates.
 */
export function flyToFolder({
  el,
  from,
  to,
  fromScale,
  toScale,
  onMakeRoom,
  onLand,
}: {
  el: HTMLElement
  from: { x: number; y: number }
  to: { x: number; y: number }
  fromScale: number
  toScale: number
  /** Shortly before landing: the strip slides along so the first slot is free. */
  onMakeRoom?: () => void
  onLand: () => void
}) {
  const tl = gsap.timeline()
  const up = { x: from.x - 18, y: from.y - 62 }
  const path = [up, { x: up.x - 60, y: up.y - 70 }, { x: to.x + 120, y: to.y - 190 }, to]
  tl.set(el, { x: from.x, y: from.y, xPercent: -50, yPercent: -50, scale: fromScale * 0.6, rotation: 6, opacity: 0, visibility: 'visible', '--lift': 1 }, 0)
  // out of the crown
  tl.to(el, { x: up.x, y: up.y, scale: fromScale, rotation: -4, opacity: 1, duration: 0.26, ease: 'power2.out' }, 0)
  // arc down into the folder
  tl.to(el, { motionPath: { path, type: 'cubic' }, duration: 0.62, ease: 'power2.inOut' }, 0.26)
  tl.to(el, { scale: toScale, rotation: 0, duration: 0.62, ease: 'power2.inOut' }, 0.26)
  tl.to(el, { '--lift': 0, duration: 0.3, ease: 'power2.in' }, 0.58)
  if (onMakeRoom) tl.call(onMakeRoom, [], 0.5)
  tl.call(onLand, [], 0.86)
  tl.set(el, { visibility: 'hidden' }, 0.92)
  return tl
}
