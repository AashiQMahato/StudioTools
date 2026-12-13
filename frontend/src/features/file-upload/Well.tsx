import { useId, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleAlert } from 'lucide-react'
import { Cloud } from './Cloud'
import { CLOUD_H, CLOUD_PATH, CLOUD_W, CLOUD_X, CLOUD_Y, LIFT, MOUTH_Y, PROCESS_DY, TILE_H, TILE_W, WELL_H, WELL_W } from './layout'
import { FileTile, RollText } from './parts'
import type { UploadFlow } from './useUploadFlow'

const SPARKS = 16
const DASHES = 12
const BURST_Y = CLOUD_Y + CLOUD_H / 2 + PROCESS_DY

/**
 * The drop well: a recessed glass stage with the dashed ring, and inside it a fixed 332×256 box
 * (drawn at `flow.scale`) holding the tray, the tiles, the cloud and every effect. Because the box
 * keeps its own coordinates, the conveyor and choreography work the same at any size.
 */
export function Well({
  flow,
  accent,
  width = WELL_W,
  height = WELL_H,
  radius = 26,
  className,
  style,
  children,
}: {
  flow: UploadFlow
  accent: string
  width?: number
  height?: number
  radius?: number
  className?: string
  style?: CSSProperties
  /** Extra decoration inside the well (corner labels…), behind the cloud. */
  children?: ReactNode
}) {
  const uid = `sl-up-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const s = flow.scale
  const showHint = flow.items.length === 0

  return (
    <div
      ref={flow.wellRef}
      className={`sl-up__well ${className ?? ''}`}
      role="button"
      tabIndex={0}
      aria-label="Drop files here, or press Enter to browse"
      style={{ width, height, borderRadius: radius, ...style }}
      {...flow.wellProps}
    >
      <svg className="sl-up__ring" width={width} height={height} aria-hidden>
        <rect data-part="ring" x={1.5} y={1.5} width={width - 3} height={height - 3} rx={radius - 1.5} strokeDasharray="7 7" strokeLinecap="round" />
      </svg>
      {children}

      <div
        ref={flow.innerRef}
        data-part="well-inner"
        className="pointer-events-none absolute"
        style={{
          left: (width - WELL_W * s) / 2,
          top: (height - WELL_H * s) / 2,
          width: WELL_W,
          height: WELL_H,
          transform: s === 1 ? undefined : `scale(${s})`,
          transformOrigin: '0 0',
          zIndex: 2,
        }}
      >
        {/* tray shadow under the stack, the cloud's floor shadow, the landing ripple */}
        <div
          data-part="tray"
          aria-hidden
          className="absolute"
          style={{ left: LIFT.x - 70, top: 236, width: 140, height: 20, zIndex: 2, opacity: 0, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(20,26,70,0.22), rgba(20,26,70,0))', filter: 'blur(3px)' }}
        />
        <div
          data-part="cloud-shadow"
          aria-hidden
          className="sl-up__cloud-shadow absolute"
          style={{ left: LIFT.x - 62, top: CLOUD_Y + CLOUD_H - 4, width: 124, height: 16, zIndex: 2 }}
        />
        <div
          data-part="floor-ripple"
          aria-hidden
          className="absolute rounded-[50%]"
          style={{ left: LIFT.x - 60, top: 226, width: 120, height: 30, zIndex: 2, opacity: 0, border: `1.5px solid ${accent}` }}
        />

        {/* drop hint (empty state) */}
        <AnimatePresence initial={false}>
          {showHint && (
            <motion.div
              key="hint"
              className="absolute inset-x-0 flex flex-col items-center text-center"
              style={{ top: 168, zIndex: 3 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15, delay: 0 } }}
              transition={{ duration: 0.25 }}
            >
              <RollText
                text={flow.hover ? 'Release to upload' : 'Drag & drop files here'}
                className="sl-up__display h-[22px] text-[16px] leading-[22px] font-semibold"
                style={{ color: flow.hover ? accent : 'var(--ink)' }}
              />
              <div className="pointer-events-auto mt-1 text-[13px]" style={{ color: 'var(--ink-2)' }}>
                or{' '}
                <button
                  type="button"
                  className="sl-up__browse"
                  onClick={(e) => {
                    e.stopPropagation()
                    flow.browse()
                  }}
                >
                  browse
                </button>{' '}
                from your device
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* tiles on the tray; anything above the mouth line is inside the cloud */}
        <div aria-hidden className="absolute inset-0" style={{ zIndex: 3, clipPath: `inset(${MOUTH_Y}px -60px -60px -60px)` }}>
          {flow.valid.map((it) => (
            <div key={it.id} data-tile={it.id} className="absolute top-0 left-0" style={{ width: TILE_W, height: TILE_H, visibility: 'hidden' }}>
              <FileTile info={it.info} />
              <span data-part="tile-alert" className="sl-up__tile-alert" style={{ opacity: 0, transform: 'scale(0)' }}>
                <CircleAlert size={13} strokeWidth={2.8} />
              </span>
            </div>
          ))}
        </div>

        {/* the cloud: position (processing) › lift + lean (hover) › squash (gulps, pop) */}
        <div data-part="cloud" className="absolute" style={{ left: CLOUD_X, top: CLOUD_Y, width: CLOUD_W, height: CLOUD_H, zIndex: 4 }}>
          <div data-part="cloud-lift">
            <div data-part="cloud-squash">
              <Cloud uid={uid} />
            </div>
          </div>
        </div>

        {/* effects above the cloud */}
        <div aria-hidden className="absolute inset-0" style={{ zIndex: 5 }}>
          <div
            data-part="seam"
            className="absolute"
            style={{
              left: LIFT.x - 50,
              top: MOUTH_Y + 2,
              width: 100,
              height: 22,
              opacity: 0,
              borderRadius: '50%',
              background: `radial-gradient(closest-side, rgba(255,255,255,0.95), color-mix(in srgb, ${accent} 55%, transparent) 55%, transparent)`,
              filter: 'blur(2px)',
            }}
          />
          {Array.from({ length: DASHES }, (_, i) => (
            <span
              key={i}
              data-part="dash"
              className="absolute top-0 left-0"
              style={{
                width: 3,
                height: 13,
                marginLeft: -1.5,
                marginTop: -6.5,
                borderRadius: 3,
                opacity: 0,
                background: `linear-gradient(180deg, #ffffff, color-mix(in srgb, ${accent} 70%, #ffffff))`,
                boxShadow: `0 0 6px color-mix(in srgb, ${accent} 70%, transparent)`,
              }}
            />
          ))}
          <div className="absolute" style={{ left: LIFT.x, top: BURST_Y, width: 0, height: 0 }}>
            {[0, 1].map((i) => (
              <div
                key={i}
                data-part="burst-ring"
                className="absolute"
                style={{ left: -CLOUD_W / 2, top: -CLOUD_H / 2 - 4, width: CLOUD_W, height: CLOUD_H, opacity: 0 }}
              >
                <svg width={CLOUD_W} height={CLOUD_H} viewBox={`0 0 ${CLOUD_W} ${CLOUD_H}`} overflow="visible">
                  <path d={CLOUD_PATH} fill="none" stroke="var(--ok-color)" strokeWidth={1.4} strokeOpacity={0.9} />
                </svg>
              </div>
            ))}
            {Array.from({ length: SPARKS }, (_, i) => (
              <span
                key={i}
                data-part="spark"
                className="absolute rounded-full"
                style={{
                  left: -3,
                  top: -3,
                  width: i % 3 === 0 ? 7 : 5,
                  height: i % 3 === 0 ? 7 : 5,
                  opacity: 0,
                  background: i % 2 ? 'var(--ok-color)' : `radial-gradient(circle at 35% 30%, #fff, ${accent})`,
                  boxShadow: `0 0 7px ${i % 2 ? 'rgba(34,197,94,0.6)' : accent}`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** The carried hand of files (and its count badge), in the root's own coordinates, above everything. */
export function FanLayer({ flow, accent, children }: { flow: UploadFlow; accent: string; children?: ReactNode }) {
  const { carry } = flow
  return (
    <div ref={flow.layerRef} data-part="flight-layer" aria-hidden className="pointer-events-none absolute inset-0" style={{ zIndex: 40 }}>
      {carry?.map((f, i) => (
        <div key={`${f.name}-${i}`} data-fan={i} className="absolute top-0 left-0" style={{ width: TILE_W, height: TILE_H, visibility: 'hidden', zIndex: 10 - i }}>
          <FileTile info={f} />
          <div data-part="reject-tint" className="absolute inset-0 rounded-[12px]" style={{ opacity: 0, background: 'rgba(239,68,68,0.42)', boxShadow: 'inset 0 0 0 2px #ef4444' }} />
        </div>
      ))}
      {carry && carry.length > 1 && (
        <span
          data-part="fan-badge"
          className="absolute top-0 left-0 grid h-[24px] min-w-[24px] place-items-center rounded-full px-1.5 text-[12.5px] font-bold text-white"
          style={{ visibility: 'hidden', zIndex: 20, background: accent, boxShadow: `0 0 0 2px #fff, 0 6px 14px -4px ${accent}` }}
        >
          {carry.length}
        </span>
      )}
      {children}
    </div>
  )
}
