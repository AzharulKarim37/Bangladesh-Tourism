'use client'

import Image from 'next/image'
import { useEffect, useRef } from 'react'

// One photo, large. The buttons and arrow keys change it.
// photos: [{ id, url, caption, details }]. openId: the photo to show, or null. onChange gets the new id, or null after closing.
export default function PhotoDialog({ photos, openId, onChange }) {
  const dialog = useRef(null)
  const index = photos.findIndex(({ id }) => id === openId)
  const open = photos[index]
  const isOpen = Boolean(open)

  useEffect(() => {
    if (isOpen && !dialog.current.open) dialog.current.showModal()
  }, [isOpen])

  const step = (by) => onChange(photos[(index + by + photos.length) % photos.length].id)
  function handleKey(event) {
    if (!open || photos.length < 2) return
    if (event.key === 'ArrowRight') step(1)
    if (event.key === 'ArrowLeft') step(-1)
  }

  return (
    <dialog
      ref={dialog} onClose={() => onChange(null)} onKeyDown={handleKey} aria-label="Photo"
      onClick={(event) => { if (event.target === dialog.current) dialog.current.close() }}
      className="m-auto w-[min(60rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl bg-surface text-brand-950 backdrop:bg-black/80"
    >
      {open && (
        <div>
          <div className="relative h-[65dvh] bg-black">
            <Image src={open.url} alt={open.caption} fill sizes="(min-width: 960px) 960px, 100vw" className="object-contain" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0 flex-1 basis-60">
              <p className="break-words font-semibold">{open.caption}</p>
              {open.details && <p className="text-sm text-brand-900/75">{open.details}</p>}
            </div>
            <div className="flex gap-2">
              {photos.length > 1 && (
                <>
                  <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="btn btn-soft btn-small">←</button>
                  <button type="button" onClick={() => step(1)} aria-label="Next photo" className="btn btn-soft btn-small">→</button>
                </>
              )}
              <button type="button" onClick={() => dialog.current.close()} className="btn btn-primary btn-small">Close</button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
