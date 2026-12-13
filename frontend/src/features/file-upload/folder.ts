import type { FileInfo } from './files'

/** A file that already lives in the folder (web page's "Recent" strip). */
export interface FolderFile extends Pick<FileInfo, 'name' | 'size' | 'kind' | 'thumb' | 'art'> {
  key: string
  when: string
  isNew?: boolean
  /** Its slot is open but the file is still in the air. */
  pending?: boolean
}

/** What the folder holds before this upload (none: uploads stay in this browser session). */
export const FOLDER_FILES: FolderFile[] = []

export const PROJECT = { folder: 'Uploads' } as const
