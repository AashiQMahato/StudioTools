import './file-upload.css'
import './web.css'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { motion } from 'motion/react'
import gsap from 'gsap'
import { ChevronRight, FolderOpen, ShieldCheck } from 'lucide-react'
import { spring } from './lib/tokens'
import { alpha } from './lib/color'
import { flyToFolder, gulp } from './choreography'
import { ACCEPT, formatSize } from './files'
import { FOLDER_FILES, PROJECT, type FolderFile } from './folder'
import { CLOUD_H, CLOUD_Y, LIFT, PROCESS_DY, ROWS_H, WEB } from './layout'
import { FileTile, RollText, StatusPill } from './parts'
import { QueueList, type FileUploadProps } from './FileUpload'
import { useUploadFlow, type UploadFlow } from './useUploadFlow'
import { DEFAULT_MAX_BYTES, maxLabel, setMaxBytes } from './lib/upload'
import type { UploadItem } from './useUploadQueue'
import { FanLayer, Well } from './Well'

export type { FileUploadHandle as FileUploadWebHandle } from './useUploadFlow'
export interface FileUploadWebProps extends FileUploadProps {
  /** The picker's file types (defaults to images, PDFs and videos). */
  accept?: string
  /** One line for the well's bottom corner instead of the default formats and size labels. */
  note?: string
  /** Largest file accepted, in bytes (defaults to 50 MB). */
  maxBytes?: number
  /** Every uploaded file, once the last one has landed in the folder strip. */
  onComplete?: (files: File[]) => void
}

const STEP = WEB.CARD_W + WEB.CARD_GAP
const STAGGER = 0.26
const RIGHT_X = WEB.PAD + WEB.LEFT_W + 24
// No app header or title block here: the well starts at the stage padding.
const MAIN_Y = WEB.PAD
const STRIP_Y = MAIN_Y + WEB.WELL_H + 22
/** Stage height: strip heading (22) + gap (8) + cards, then the bottom padding. Must match web.css. */
export const STAGE_H = STRIP_Y + 30 + WEB.CARD_H + WEB.PAD
/** The panel spans the well and the strip; the pill stays pinned to its bottom. */
const PANEL_H = STAGE_H - MAIN_Y - WEB.PAD

/**
 * Desktop version: a folder upload stage. A wide drop well (the same cloud, drawn at
 * 1.2×) on the left with the folder's recent files under it, the upload panel on the right. While
 * files hover, the rest of the page steps back. After the check, each uploaded file pops out of the
 * cloud and lands at the front of the folder strip.
 */
export function FileUploadWeb({ ref, theme = 'light', accent = '#2F7BFF', particles = true, onChange, accept = ACCEPT, note, maxBytes = DEFAULT_MAX_BYTES, onComplete }: FileUploadWebProps) {
  setMaxBytes(maxBytes)
  const [folderNew, setFolderNew] = useState<FolderFile[]>([])
  const [flyers, setFlyers] = useState<UploadItem[]>([])
  const flowRef = useRef<UploadFlow | null>(null)

  const flow = useUploadFlow({
    ref,
    particles,
    scale: WEB.SCALE,
    onChange,
    onDone: () => {
      const f = flowRef.current
      if (!f) return
      const done = f.queue.itemsRef.current.filter((i) => i.status === 'done')
      if (f.reduce) {
        setFolderNew(done.map(toFolderFile).reverse())
        complete(done)
        return
      }
      f.later(0.7, () => setFlyers(done))
    },
    onReset: () => {
      setFolderNew([])
      setFlyers([])
    },
  })
  flowRef.current = flow
  const completeRef = useRef(onComplete)
  completeRef.current = onComplete
  const complete = (done: UploadItem[]) => completeRef.current?.(done.flatMap((i) => (i.info.file ? [i.info.file] : [])))

  // ---- uploaded files fly from the cloud into the folder ------------------------------------------
  useLayoutEffect(() => {
    const f = flowRef.current
    const root = f?.rootRef.current
    if (!f || !root || !flyers.length) return
    const o = f.innerOrigin()
    const s = WEB.SCALE
    const from = { x: o.x + LIFT.x * s, y: o.y + (CLOUD_Y + CLOUD_H / 2 + PROCESS_DY - 8) * s }
    const slot = root.querySelector('[data-part="folder-slot"]')!.getBoundingClientRect()
    const to = f.toLocal(slot.left + slot.width / 2, slot.top + slot.height / 2)
    flyers.forEach((it, i) => {
      const el = root.querySelector<HTMLElement>(`[data-flyer="${it.id}"]`)
      if (!el) return
      const tl = gsap.timeline({ delay: i * STAGGER })
      tl.call(() => void f.track(gulp(root)), [], 0)
      tl.add(
        flyToFolder({
          el,
          from,
          to,
          fromScale: s * 0.92,
          toScale: 0.78,
          onMakeRoom: () => setFolderNew((prev) => [{ ...toFolderFile(it), pending: true }, ...prev]),
          onLand: () => setFolderNew((prev) => prev.map((x) => (x.key === it.id ? { ...x, pending: false } : x))),
        }),
        0,
      )
      f.track(tl)
    })
    f.later((flyers.length - 1) * STAGGER + 1.15, () => {
      setFlyers([])
      complete(flyers)
    })
  }, [flyers])

  const folder = [...folderNew, ...FOLDER_FILES]
  const count = FOLDER_FILES.length + folderNew.filter((f) => !f.pending).length

  return (
    <div
      ref={flow.rootRef}
      className="sl-up sl-up-web"
      data-theme={theme}
      style={{ '--accent': accent } as CSSProperties}
      role="group"
      aria-label={`${PROJECT.folder} folder, upload files`}
    >
      {/* ---------- the drop well ---------- */}
      <Well flow={flow} accent={accent} width={WEB.LEFT_W} height={WEB.WELL_H} radius={28} style={{ position: 'absolute', left: WEB.PAD, top: MAIN_Y }}>
        <span className="sl-up-web__corner sl-up__glass" style={{ left: 14, top: 14 }}>
          <FolderOpen size={14} strokeWidth={2.3} style={{ color: accent }} />
          Uploading to {PROJECT.folder}
        </span>
        <span className="sl-up-web__corner" style={{ left: 12, bottom: 10, color: 'var(--ink-3)' }}>
          {note ?? 'PNG · JPG · PDF · MP4'}
        </span>
        {!note && (
          <span className="sl-up-web__corner" style={{ right: 12, bottom: 10, color: 'var(--ink-3)' }}>
            Up to {maxLabel()} each
          </span>
        )}
      </Well>

      {/* ---------- folder strip ---------- */}
      <div className="absolute" style={{ left: WEB.PAD, top: STRIP_Y, width: WEB.LEFT_W }} data-dim>
        <div className="flex h-[22px] items-center justify-between">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            Recent in {PROJECT.folder}
            <span className="rounded-full px-2 py-[1px] text-[11.5px] font-semibold tabular-nums" style={{ background: 'color-mix(in srgb, var(--ink) 6%, transparent)', color: 'var(--ink-2)' }}>
              <RollText text={`${count} files`} className="h-[16px] leading-[16px]" />
            </span>
          </div>
          <button type="button" className="flex items-center gap-0.5 text-[13px] font-semibold" style={{ color: accent }}>
            View all <ChevronRight size={14} strokeWidth={2.4} />
          </button>
        </div>
        <div className="relative mt-2" style={{ height: WEB.CARD_H, clipPath: 'inset(-30px 0px -30px -30px)' }}>
          <div data-part="folder-slot" aria-hidden className="pointer-events-none absolute" style={{ left: 6, top: 6, width: WEB.CARD_W - 12, height: WEB.THUMB_H }} />
          {folder.map((file, i) => (
            <FolderCard key={file.key} file={file} index={i} accent={accent} />
          ))}
        </div>
      </div>

      {/* ---------- upload panel ---------- */}
      <div className="sl-up-web__panel absolute" style={{ left: RIGHT_X, top: MAIN_Y, width: WEB.RIGHT_W, height: PANEL_H }}>
        <div className="flex h-[48px] items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <RollText text={flow.title} className="sl-up__display h-[27px] text-[21px] leading-[27px] font-[650]" />
            <RollText text={flow.subtitle} className="mt-[1px] h-[18px] text-[13px] leading-[18px]" style={{ color: 'var(--ink-2)' }} />
          </div>
          <div className="sl-up__glass mt-0.5 flex h-[28px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold">
            <ShieldCheck size={13} strokeWidth={2.4} style={{ color: accent }} />
            Encrypted
          </div>
        </div>

        <div className="relative mt-3.5" style={{ height: ROWS_H }}>
          <QueueList flow={flow} accent={accent} items={flow.items} />
        </div>

        <div className="absolute inset-x-6 bottom-[22px]">
          <StatusPill mode={flow.pillMode} label={flow.pillLabel} accent={accent} theme={theme} onClick={flow.onPill} />
        </div>
      </div>

      <input ref={flow.inputRef} type="file" multiple accept={accept} hidden onChange={flow.onInputChange} />
      <FanLayer flow={flow} accent={accent}>
        {flyers.map((it) => (
          <div key={it.id} data-flyer={it.id} className="absolute top-0 left-0" style={{ width: 64, height: 82, visibility: 'hidden' }}>
            <FileTile info={it.info} />
          </div>
        ))}
      </FanLayer>
      <div className="sl-up__sr" aria-live="polite">
        {flow.announce}
      </div>
    </div>
  )
}

function toFolderFile(it: UploadItem): FolderFile {
  return { key: it.id, name: it.info.name, size: it.info.size, kind: it.info.kind, thumb: it.info.thumb, art: it.info.art, when: 'Just now', isNew: true }
}

/** One file in the folder strip. New ones arrive at the front with a pop; the rest slide along. */
function FolderCard({ file, index, accent }: { file: FolderFile; index: number; accent: string }) {
  const visible = index < WEB.SLOTS
  const arrived = file.isNew && !file.pending
  return (
    <motion.div
      className="sl-up-web__card"
      style={{ width: WEB.CARD_W }}
      initial={file.isNew ? { x: 0, opacity: 0, scale: 0.9 } : false}
      animate={{ x: index * STEP, opacity: visible && !file.pending ? 1 : 0, scale: file.pending ? 0.9 : 1 }}
      transition={{ x: spring.morph, scale: spring.bouncy, opacity: { duration: arrived && index === 0 ? 0.1 : 0.3 } }}
    >
      <motion.div
        className="sl-up-web__thumb"
        initial={file.isNew ? { boxShadow: `0 0 0 0px ${alpha(accent, 0.5)}` } : false}
        animate={arrived ? { boxShadow: [`0 0 0 0px ${alpha(accent, 0.55)}`, `0 0 0 8px ${alpha(accent, 0)}`] } : undefined}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      >
        <div style={{ width: 64, height: 82, transform: 'scale(0.78)' }}>
          <FileTile info={file} />
        </div>
        {arrived && (
          <motion.span
            className="absolute top-[7px] left-[7px] rounded-full px-[7px] py-[2px] text-[10px] font-bold text-white"
            style={{ background: accent, boxShadow: `0 4px 10px -3px ${alpha(accent, 0.7)}` }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ ...spring.bouncy, delay: 0.12 }}
          >
            New
          </motion.span>
        )}
      </motion.div>
      <div className="px-1.5 pt-2">
        <div className="truncate text-[12.5px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
          {file.name}
        </div>
        <div className="mt-[2px] truncate text-[11.5px]" style={{ color: 'var(--ink-3)' }}>
          {formatSize(file.size)} · {file.when}
        </div>
      </div>
    </motion.div>
  )
}
