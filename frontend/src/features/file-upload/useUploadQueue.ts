import { useCallback, useEffect, useRef, useState } from 'react'
import { MAX_BYTES, UploadError, maxLabel, finalizeUploads, resetUploadService, uploadFile } from './lib/upload'
import type { FileInfo } from './files'

export type ItemStatus = 'queued' | 'uploading' | 'done' | 'failed' | 'rejected'
export type QueuePhase = 'empty' | 'uploading' | 'attention' | 'processing' | 'done'

export interface UploadItem {
  id: string
  info: FileInfo
  status: ItemStatus
  error?: string
  /** Position in the batch (stack slot for the tile). */
  slot: number
}

/**
 * The real uploader, independent of any animation: validates files, uploads them one at a time,
 * keeps per-file progress in a ref (read every frame by the visuals), lets you retry, remove and
 * cancel, and runs server processing once every file is in.
 */
export function useUploadQueue(onChange?: (items: UploadItem[], phase: QueuePhase) => void) {
  const [items, setItems] = useState<UploadItem[]>([])
  const [phase, setPhase] = useState<QueuePhase>('empty')
  const itemsRef = useRef<UploadItem[]>([])
  const phaseRef = useRef<QueuePhase>('empty')
  const progress = useRef(new Map<string, number>())
  const aborts = useRef(new Map<string, AbortController>())
  const nextId = useRef(0)
  const batch = useRef(0)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const commit = useCallback((next: UploadItem[]) => {
    itemsRef.current = next
    setItems(next)
  }, [])
  const setPhaseBoth = useCallback((p: QueuePhase) => {
    phaseRef.current = p
    setPhase(p)
  }, [])
  const patch = useCallback(
    (id: string, change: Partial<UploadItem>) => commit(itemsRef.current.map((it) => (it.id === id ? { ...it, ...change } : it))),
    [commit],
  )

  const settle = useCallback(() => {
    const list = itemsRef.current
    if (list.some((i) => i.status === 'queued' || i.status === 'uploading')) return
    const valid = list.filter((i) => i.status !== 'rejected')
    if (!valid.length) {
      setPhaseBoth(list.length ? 'attention' : 'empty')
      return
    }
    if (valid.some((i) => i.status === 'failed')) {
      setPhaseBoth('attention')
      return
    }
    if (phaseRef.current === 'processing' || phaseRef.current === 'done') return
    setPhaseBoth('processing')
    const b = batch.current
    finalizeUploads().then(() => {
      if (b === batch.current && phaseRef.current === 'processing') setPhaseBoth('done')
    })
  }, [setPhaseBoth])

  const pump = useCallback(() => {
    const list = itemsRef.current
    if (list.some((i) => i.status === 'uploading')) return
    const next = list.find((i) => i.status === 'queued')
    if (!next) return settle()
    setPhaseBoth('uploading')
    const ctrl = new AbortController()
    aborts.current.set(next.id, ctrl)
    progress.current.set(next.id, 0)
    patch(next.id, { status: 'uploading', error: undefined })
    const b = batch.current
    uploadFile(next.info, (p) => progress.current.set(next.id, p), ctrl.signal).then(
      () => {
        if (b !== batch.current) return
        aborts.current.delete(next.id)
        progress.current.set(next.id, 1)
        patch(next.id, { status: 'done' })
        pump()
      },
      (err: unknown) => {
        if (b !== batch.current) return
        aborts.current.delete(next.id)
        if (err instanceof UploadError && err.code === 'aborted') return
        patch(next.id, { status: 'failed', error: err instanceof Error ? err.message : 'Upload failed' })
        pump()
      },
    )
  }, [patch, settle, setPhaseBoth])

  /** Validate and queue files; returns the new items (rejected ones included) in order. */
  const add = useCallback(
    (files: FileInfo[]) => {
      if (phaseRef.current === 'done') reset()
      const existing = itemsRef.current
      const fresh: UploadItem[] = []
      files.forEach((info) => {
        if (existing.some((e) => e.info.name === info.name && e.info.size === info.size && e.status !== 'rejected')) return
        const id = `f${++nextId.current}`
        const tooBig = info.size > MAX_BYTES
        const unsupported = info.kind === 'other'
        const error = tooBig ? `Too large · ${(info.size / 1048576).toFixed(0)} MB (max ${maxLabel()})` : unsupported ? 'This file type isn’t supported' : undefined
        fresh.push({ id, info, status: error ? 'rejected' : 'queued', error, slot: existing.length + fresh.length })
      })
      if (!fresh.length) return fresh
      commit([...existing, ...fresh])
      pump()
      if (!fresh.some((f) => f.status === 'queued')) settle()
      return fresh
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [commit, pump, settle],
  )

  const retry = useCallback(
    (id?: string) => {
      const target = itemsRef.current.find((i) => i.status === 'failed' && (!id || i.id === id))
      if (!target) return
      patch(target.id, { status: 'queued', error: undefined })
      setPhaseBoth('uploading')
      pump()
    },
    [patch, pump, setPhaseBoth],
  )

  const remove = useCallback(
    (id: string) => {
      aborts.current.get(id)?.abort()
      aborts.current.delete(id)
      progress.current.delete(id)
      const item = itemsRef.current.find((i) => i.id === id)
      if (item?.info.thumb?.startsWith('blob:')) URL.revokeObjectURL(item.info.thumb)
      commit(itemsRef.current.filter((i) => i.id !== id))
      if (!itemsRef.current.length) {
        setPhaseBoth('empty')
        return
      }
      pump()
    },
    [commit, pump, setPhaseBoth],
  )

  function reset() {
    batch.current++
    aborts.current.forEach((c) => c.abort())
    aborts.current.clear()
    progress.current.clear()
    itemsRef.current.forEach((i) => i.info.thumb?.startsWith('blob:') && URL.revokeObjectURL(i.info.thumb))
    resetUploadService()
    commit([])
    setPhaseBoth('empty')
  }

  useEffect(() => {
    onChangeRef.current?.(items, phase)
  }, [items, phase])

  useEffect(
    () => () => {
      batch.current++
      aborts.current.forEach((c) => c.abort())
    },
    [],
  )

  return {
    items,
    phase,
    itemsRef,
    phaseRef,
    progress,
    add,
    retry,
    remove,
    reset: useCallback(reset, [commit, setPhaseBoth]),
  }
}

