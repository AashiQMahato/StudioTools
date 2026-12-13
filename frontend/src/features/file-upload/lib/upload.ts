/**
 * Upload API. There is no storage server: "uploading" reads the file in the browser, and the
 * progress is the real read progress (FileReader onprogress). A read error rejects with
 * UploadError('connection_lost') so the retry animation fires.
 * shortcut: files stay in this tab; swap uploadFile for a presigned PUT (XHR upload.onprogress) when storage exists.
 */
export const DEFAULT_MAX_BYTES = 50 * 1024 * 1024
/** Per-file size limit. A live binding: the mounted uploader sets it (see FileUploadWeb's maxBytes). */
export let MAX_BYTES = DEFAULT_MAX_BYTES
// shortcut: one limit for the whole page, fine while a page shows one uploader; make it per-queue if two ever share a page.
export function setMaxBytes(bytes: number) {
  MAX_BYTES = bytes
}
/** "50 MB" */
export const maxLabel = () => `${Math.round(MAX_BYTES / 1048576)} MB`

export interface UploadTarget {
  name: string
  size: number
  /** The real file; samples without one complete at once. */
  file?: Blob
}

export class UploadError extends Error {
  code: 'connection_lost' | 'aborted'
  constructor(message: string, code: 'connection_lost' | 'aborted') {
    super(message)
    this.code = code
  }
}

let dropNext: number | null = null

/** Make the next upload fail part-way (to try the retry flow). */
export function simulateDropout(at = 0.62) {
  dropNext = at
}

export function uploadFile(file: UploadTarget, onProgress: (fraction: number) => void, signal?: AbortSignal): Promise<{ url: string }> {
  const failAt = dropNext
  dropNext = null
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new UploadError('Upload cancelled', 'aborted'))
    onProgress(0)
    if (!file.file) {
      onProgress(1)
      return resolve({ url: '' })
    }
    const reader = new FileReader()
    const abort = () => reader.abort()
    signal?.addEventListener('abort', abort, { once: true })
    const done = () => signal?.removeEventListener('abort', abort)
    reader.onprogress = (e) => {
      const p = e.lengthComputable && e.total ? e.loaded / e.total : 0
      if (failAt !== null && p >= failAt) {
        onProgress(failAt)
        reader.abort()
        return
      }
      onProgress(p)
    }
    reader.onload = () => {
      done()
      onProgress(1)
      resolve({ url: '' })
    }
    reader.onabort = () => {
      done()
      reject(signal?.aborted ? new UploadError('Upload cancelled', 'aborted') : new UploadError('Connection lost', 'connection_lost'))
    }
    reader.onerror = () => {
      done()
      reject(new UploadError('Connection lost', 'connection_lost'))
    }
    reader.readAsArrayBuffer(file.file)
  })
}

/** Nothing to finish server-side. */
export function finalizeUploads(): Promise<void> {
  return Promise.resolve()
}

/** A new batch. */
export function resetUploadService() {
  dropNext = null
}
