import './file-upload.css'
import type { CSSProperties, Ref } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ShieldCheck } from 'lucide-react'
import { ACCEPT } from './files'
import { ROWS_H } from './layout'
import { EmptyInfo, QueueRow, RollText, StatusPill } from './parts'
import { useUploadFlow, type FileUploadHandle } from './useUploadFlow'
import type { QueuePhase, UploadItem } from './useUploadQueue'
import { FanLayer, Well } from './Well'

export type { FileUploadHandle } from './useUploadFlow'

export interface FileUploadProps {
  ref?: Ref<FileUploadHandle>
  theme?: 'light' | 'dark'
  accent?: string
  particles?: boolean
  /** Called whenever the real queue changes (never waits for an animation). */
  onChange?: (items: UploadItem[], phase: QueuePhase) => void
}

/** Mobile card: header, the drop well with the cloud, the queue and the status pill. */
export function FileUpload({ ref, theme = 'light', accent = '#2F7BFF', particles = true, onChange }: FileUploadProps) {
  const flow = useUploadFlow({ ref, particles, onChange })
  const { items } = flow

  return (
    <div
      ref={flow.rootRef}
      className="sl-up"
      data-theme={theme}
      style={{ '--accent': accent } as CSSProperties}
      role="group"
      aria-label="Upload files"
    >
      {/* ---------- header ---------- */}
      <div className="flex h-[46px] items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <RollText text={flow.title} className="sl-up__display h-[26px] text-[21px] leading-[26px] font-[650]" />
          <RollText text={flow.subtitle} className="mt-[1px] h-[18px] text-[13px] leading-[18px]" style={{ color: 'var(--ink-2)' }} />
        </div>
        <div className="sl-up__glass mt-0.5 flex h-[28px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold">
          <ShieldCheck size={13} strokeWidth={2.4} style={{ color: accent }} />
          Encrypted
        </div>
      </div>

      {/* ---------- the well ---------- */}
      <Well flow={flow} accent={accent} className="mt-3.5" />

      {/* ---------- queue ---------- */}
      <div className="relative mt-3.5" style={{ height: ROWS_H }}>
        <QueueList flow={flow} accent={accent} items={items} />
      </div>

      {/* ---------- status pill ---------- */}
      <div className="mt-4">
        <StatusPill mode={flow.pillMode} label={flow.pillLabel} accent={accent} theme={theme} onClick={flow.onPill} />
      </div>

      <input ref={flow.inputRef} type="file" multiple accept={ACCEPT} hidden onChange={flow.onInputChange} />
      <FanLayer flow={flow} accent={accent} />
      <div className="sl-up__sr" aria-live="polite">
        {flow.announce}
      </div>
    </div>
  )
}

/** The rows area: the empty explainer, then one row per file. */
export function QueueList({ flow, accent, items }: { flow: ReturnType<typeof useUploadFlow>; accent: string; items: UploadItem[] }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {items.length === 0 ? (
        <motion.div key="empty" className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.18, delay: 0 } }}>
          <EmptyInfo accent={accent} />
        </motion.div>
      ) : (
        <motion.div key="rows" className="sl-up__rows absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: 1 }}>
          <AnimatePresence initial>
            {items.map((it, i) => (
              <QueueRow key={it.id} item={it} view={flow.rowView(it)} index={i} onRetry={() => flow.queue.retry(it.id)} onRemove={() => flow.removeItem(it.id)} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
