import type { CSSProperties, ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleAlert, FolderUp, Play, RotateCw, X } from 'lucide-react'
import { spring } from './lib/tokens'
import { alpha } from './lib/color'
import { maxLabel } from './lib/upload'
import { extOf, formatSize, type FileInfo } from './files'
import { ROW_GAP, ROW_H, TILE_H, TILE_W } from './layout'

/* ---- file tiles ------------------------------------------------------------------------- */

/** A glossy document tile: photo print, PDF page or video still. Always 64×82; scale the wrapper. */
export function FileTile({ info, style }: { info: Pick<FileInfo, 'name' | 'kind' | 'thumb' | 'art'>; style?: CSSProperties }) {
  const ext = extOf(info.name)
  if (info.art === 'swatches') {
    // a moodboard print: four soft colour fields
    return (
      <div className="sl-up__tile sl-up__tile--image" style={style}>
        <div className="grid size-full grid-cols-2 grid-rows-2 gap-[2px] overflow-hidden rounded-[9px]">
          {['linear-gradient(150deg,#ffd6b8,#ff9f87)', 'linear-gradient(150deg,#c9d8ff,#8fa8ff)', 'linear-gradient(150deg,#d9f1e4,#8fd6b0)', 'linear-gradient(150deg,#f3e3ff,#c39cf2)'].map((bg) => (
            <span key={bg} style={{ background: bg }} />
          ))}
        </div>
        <span className="sl-up__ext sl-up__ext--glass" style={{ left: 8, bottom: 8 }}>
          {ext}
        </span>
      </div>
    )
  }
  if (info.art === 'palette') {
    // a swatch file: five colour bars on a page
    return (
      <div className="sl-up__tile" style={style}>
        <div className="absolute inset-x-[9px] top-[12px] flex h-[34px] gap-[3px]">
          {['#1f2a6b', '#2f7bff', '#7cc4ff', '#ffd27a', '#ff8a6b'].map((c) => (
            <span key={c} className="flex-1 rounded-[3px]" style={{ background: c }} />
          ))}
        </div>
        <span className="absolute inset-x-[9px] top-[52px] h-[3px] rounded-full bg-[#c9ccd6]" />
        <span className="sl-up__fold" />
        <span className="sl-up__ext" style={{ background: 'linear-gradient(180deg, #8b8fa3, #6b7084)' }}>
          {ext}
        </span>
      </div>
    )
  }
  if (info.kind === 'image' && info.thumb) {
    return (
      <div className="sl-up__tile sl-up__tile--image" style={style}>
        <img src={info.thumb} alt="" draggable={false} />
        <span className="sl-up__ext sl-up__ext--glass" style={{ left: 8, bottom: 8 }}>
          {ext}
        </span>
      </div>
    )
  }
  if (info.kind === 'video') {
    return (
      <div className="sl-up__tile sl-up__tile--video" style={style}>
        {info.thumb ? <img src={info.thumb} alt="" draggable={false} /> : <div className="size-full" style={{ background: 'linear-gradient(160deg, #3b3a7a, #c75b8f)' }} />}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(8,8,20,0) 40%, rgba(8,8,20,0.55) 100%)' }} />
        <span
          className="absolute top-1/2 left-1/2 grid size-[26px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
          style={{
            background: 'rgba(255,255,255,0.28)',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.55), 0 4px 10px -2px rgba(0,0,20,0.4)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
          }}
        >
          <Play size={11} fill="#fff" color="#fff" style={{ marginLeft: 1.5 }} />
        </span>
        <span className="absolute right-[6px] bottom-[6px] text-[8.5px] font-semibold text-white/90 tabular-nums">0:24</span>
        <span className="sl-up__ext sl-up__ext--glass">{ext}</span>
      </div>
    )
  }
  // documents: a white page with a folded corner, a coloured label and a few lines of text
  const tag = info.kind === 'pdf' ? '#F2453D' : '#6B7280'
  return (
    <div className="sl-up__tile" style={style}>
      <div className="absolute inset-x-[9px] top-[12px] flex flex-col gap-[4px]">
        <span className="h-[4px] w-[30px] rounded-full" style={{ background: '#2b2d3a', opacity: 0.85 }} />
        <span className="h-[3px] w-[40px] rounded-full bg-[#c9ccd6]" />
        <span className="h-[3px] w-[36px] rounded-full bg-[#c9ccd6]" />
        <span className="mt-[2px] flex h-[16px] items-end gap-[3px]">
          {[7, 12, 9, 15, 11].map((h, i) => (
            <span key={i} className="w-[5px] rounded-[1.5px]" style={{ height: h, background: i === 3 ? tag : alpha(tag, 0.28) }} />
          ))}
        </span>
        <span className="h-[3px] w-[38px] rounded-full bg-[#dcdee6]" />
      </div>
      <span className="sl-up__fold" />
      <span className="sl-up__ext" style={{ background: `linear-gradient(180deg, ${alpha(tag, 0.85)}, ${tag})` }}>
        {ext}
      </span>
    </div>
  )
}

/** The same tile at row size. */
export function MiniTile({ info }: { info: Pick<FileInfo, 'name' | 'kind' | 'thumb' | 'art'> }) {
  const s = 0.5
  return (
    <div className="relative shrink-0" style={{ width: TILE_W * s, height: TILE_H * s }}>
      <div className="absolute top-0 left-0" style={{ transform: `scale(${s})`, transformOrigin: '0 0' }}>
        <FileTile info={info} />
      </div>
    </div>
  )
}

/* ---- rolling text ------------------------------------------------------------------------- */

/** Text that rolls up when it changes (crisp, no blur). */
export function RollText({ text, className, style }: { text: string; className?: string; style?: CSSProperties }) {
  return (
    <span className={`relative block overflow-hidden ${className ?? ''}`} style={style}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={text}
          className="block whitespace-nowrap"
          initial={{ y: '85%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '-85%', opacity: 0, transition: { duration: 0.18, delay: 0 } }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/* ---- queue rows ------------------------------------------------------------------------------- */

export type RowView = 'waiting' | 'connecting' | 'uploading' | 'done' | 'failed' | 'rejected'

export interface RowItem {
  id: string
  info: FileInfo
  error?: string
}

const swap = {
  initial: { opacity: 0, scale: 0.6 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.6, transition: { duration: 0.14, delay: 0 } },
  transition: spring.snappy,
}

export function QueueRow({
  item,
  view,
  index,
  onRetry,
  onRemove,
}: {
  item: RowItem
  view: RowView
  index: number
  onRetry: () => void
  onRemove: () => void
}) {
  const { info } = item
  const meta: Record<RowView, ReactNode> = {
    waiting: <>{formatSize(info.size)} · Up next</>,
    connecting: <>{formatSize(info.size)} · Connecting…</>,
    // one text node: the conveyor rewrites it every frame
    uploading: <span data-row-meta={item.id}>{`0 of ${formatSize(info.size)}`}</span>,
    done: <>{formatSize(info.size)} · Uploaded</>,
    failed: <span style={{ color: 'var(--danger)' }}>Connection lost · tap Retry</span>,
    rejected: <span style={{ color: 'var(--danger)' }}>{item.error ?? 'Not allowed'}</span>,
  }

  return (
    <motion.div
      layout="position"
      className="sl-up__row flex items-center gap-3 pr-3 pl-3"
      data-row={item.id}
      data-view={view}
      initial={{ opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18, delay: 0 } }}
      transition={{ ...spring.smooth, delay: 0.08 + index * 0.07 }}
      style={{ height: ROW_H, marginBottom: ROW_GAP, flexShrink: 0 }}
    >
      <div className="relative">
        <MiniTile info={info} />
      </div>
      <div className="relative min-w-0 flex-1 leading-tight">
        <div className="truncate text-[14px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
          {info.name}
        </div>
        {/* keyed by view: React never reuses a node the conveyor has written into */}
        <div key={view} className="mt-[3px] truncate text-[12px] tabular-nums" style={{ color: 'var(--ink-2)' }}>
          {meta[view]}
        </div>
      </div>
      <div className="relative flex h-8 w-[64px] shrink-0 items-center justify-end">
        <AnimatePresence mode="popLayout" initial={false}>
          {view === 'uploading' && (
            <motion.span
              key="pct"
              data-row-pct={item.id}
              className="sl-up__display text-[15px] font-semibold tabular-nums"
              style={{ color: 'var(--accent)' }}
              {...swap}
            >
              0%
            </motion.span>
          )}
          {view === 'done' && (
            <motion.span key="done" className="grid size-[26px] place-items-center rounded-full" style={doneDot} {...swap}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                <motion.path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  stroke="#fff"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.4, delay: 0.06, ease: [0.65, 0, 0.35, 1] }}
                />
              </svg>
            </motion.span>
          )}
          {view === 'failed' && (
            <motion.button key="retry" type="button" className="sl-up__row-btn flex items-center gap-1" onClick={onRetry} {...swap}>
              <RotateCw size={12} strokeWidth={2.6} />
              Retry
            </motion.button>
          )}
          {(view === 'waiting' || view === 'rejected' || view === 'connecting') && (
            <motion.button key="x" type="button" className="sl-up__icon-btn" aria-label={`Remove ${info.name}`} onClick={onRemove} {...swap}>
              {view === 'rejected' ? <CircleAlert size={17} color="var(--danger)" /> : <X size={16} strokeWidth={2.2} />}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

const doneDot: CSSProperties = {
  background: 'radial-gradient(circle at 35% 30%, #6ee7a0, var(--ok-color) 60%, #15a34a)',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), 0 4px 10px -3px rgba(34,197,94,0.7)',
}

/** Shown in the rows area before anything is dropped. */
export function EmptyInfo({ accent }: { accent: string }) {
  const kinds: Pick<FileInfo, 'name' | 'kind' | 'thumb'>[] = [
    { name: 'a.pdf', kind: 'pdf' },
    { name: 'a.mp4', kind: 'video' },
  ]
  return (
    <motion.div
      className="flex h-full flex-col items-center justify-center text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.2, delay: 0 } }}
    >
      <div className="relative mb-3 flex h-[46px] items-end justify-center">
        {kinds.map((k, i) => (
          <div key={k.name} style={{ transform: `rotate(${i ? 9 : -9}deg) translate(${i ? 6 : -6}px, ${i ? 2 : 0}px)`, opacity: 0.9 }}>
            <MiniTile info={k} />
          </div>
        ))}
      </div>
      <div className="text-[14px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
        Photos, documents and videos
      </div>
      <div className="mt-1 text-[12.5px]" style={{ color: 'var(--ink-2)' }}>
        Up to {maxLabel()} each · <span style={{ color: accent, fontWeight: 600 }}>10 files</span> at a time
      </div>
    </motion.div>
  )
}

/* ---- status pill --------------------------------------------------------------------------------- */

export type PillMode = 'idle' | 'uploading' | 'attention' | 'processing' | 'done'

/**
 * The footer button. Idle: "Browse files". While uploading it becomes the progress bar: the accent
 * fill grows with --total (set per frame on the pill) and the label is drawn twice, dark over the
 * track and white over the fill, so it inverts exactly where the fill passes.
 */
export function StatusPill({
  mode,
  label,
  accent,
  theme,
  onClick,
}: {
  mode: PillMode
  label: string
  accent: string
  theme: 'light' | 'dark'
  onClick: () => void
}) {
  const busy = mode === 'uploading' || mode === 'processing'
  const solid = mode === 'idle'
  const right =
    mode === 'uploading' ? (
      <span data-part="pill-pct" className="tabular-nums opacity-90">
        0%
      </span>
    ) : mode === 'attention' ? (
      <span className="flex items-center gap-1.5">
        <RotateCw size={15} strokeWidth={2.4} /> Retry
      </span>
    ) : null

  const content = (ink: string, key: string) => (
    <div className="sl-up__pill-label" style={{ color: ink, justifyContent: mode === 'done' || solid || mode === 'processing' ? 'center' : 'space-between' }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={`${key}-${mode}-${label}`}
          className="flex items-center gap-2"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14, transition: { duration: 0.16, delay: 0 } }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        >
          {solid && <FolderUp size={18} strokeWidth={2.2} />}
          {mode === 'done' && (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <motion.path
                d="M5 12.5l4.5 4.5L19 7.5"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, delay: 0.12, ease: [0.65, 0, 0.35, 1] }}
              />
            </svg>
          )}
          {label}
        </motion.span>
      </AnimatePresence>
      {right}
    </div>
  )

  const track = solid ? 'var(--btn-bg)' : mode === 'attention' ? alpha('#EF4444', 0.12) : 'var(--track)'
  const darkInk = solid ? 'var(--btn-ink)' : mode === 'attention' ? '#DC2626' : 'var(--ink)'
  return (
    <motion.button
      type="button"
      data-part="pill"
      className="sl-up__pill"
      disabled={busy}
      aria-label={label}
      onClick={onClick}
      initial={false}
      animate={{
        backgroundColor: track,
        boxShadow:
          mode === 'done'
            ? `0 1px 2px rgba(0,0,0,0.15), 0 16px 30px -12px ${alpha(accent, 0.75)}`
            : solid
              ? `0 1px 2px rgba(0,0,0,0.2), 0 12px 26px -12px ${alpha(theme === 'dark' ? '#000000' : '#0E0E13', 0.5)}`
              : 'inset 0 1.5px 3px rgba(16,18,40,0.08), 0 0 0 0 rgba(0,0,0,0)',
      }}
      transition={{ duration: 0.35 }}
      whileTap={busy ? undefined : { scale: 0.97 }}
    >
      {content(darkInk, 'a')}
      {!solid && (
        <div className="sl-up__pill-fill" style={mode === 'attention' ? { background: 'linear-gradient(180deg, #ff7676, #ef4444)' } : undefined}>
          {content('#ffffff', 'b')}
        </div>
      )}
    </motion.button>
  )
}
