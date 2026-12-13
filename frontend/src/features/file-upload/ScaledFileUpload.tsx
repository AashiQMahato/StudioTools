import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { FileUploadWeb, STAGE_H, type FileUploadWebProps } from './FileUploadWeb'

const STAGE_W = 1200

/** Follow the site theme (the `dark-mode` class on <html>, toggled by the navbar). */
function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}
const readTheme = () => (document.documentElement.classList.contains('dark-mode') ? 'dark' : 'light')

/** The uploader stage at the site's theme. Its 1200-wide stage is fixed geometry, so narrower boxes scale it down whole. */
export function ScaledFileUpload({ className, ...props }: Omit<FileUploadWebProps, 'theme'> & { className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => 'light' as const)
  const boxRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const observer = new ResizeObserver(([entry]) => entry && setScale(Math.min(1, entry.contentRect.width / STAGE_W)))
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={boxRef} className={className} style={{ height: STAGE_H * scale }}>
      <div className="mx-auto overflow-hidden rounded-[28px]" style={{ width: STAGE_W * scale, height: STAGE_H * scale }}>
        <div style={{ width: STAGE_W, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
          <FileUploadWeb theme={theme} {...props} />
        </div>
      </div>
    </div>
  )
}
