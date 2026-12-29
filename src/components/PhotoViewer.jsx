'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Icon from './Icon'
import PhotoDialog from './PhotoDialog'

// Three rows of three. With more photos, the last tile shows how many are left.
const TILES = 9

// A grid of visitor photos with a filter for spots. A photo opens large, and the arrow keys change it.
// photos: [{ id, url, caption, author, date, spot }]
export default function PhotoViewer({ photos }) {
  const [spot, setSpot] = useState(null)
  const [all, setAll] = useState(false)
  const [openId, setOpenId] = useState(null)
  const grid = useRef(null)

  const spots = [...new Set(photos.map((photo) => photo.spot).filter(Boolean))].sort()
  const matching = spot ? photos.filter((photo) => photo.spot === spot) : photos
  const folded = !all && matching.length > TILES
  const shown = folded ? matching.slice(0, TILES - 1) : matching
  const left = matching.length - shown.length

  // Keyboard users continue at the first new photo, or at the tile after folding.
  function fold(value) {
    flushSync(() => setAll(!value))
    const tile = grid.current.children[TILES - 1]?.querySelector('button')
    tile?.focus({ preventScroll: !value })
  }

  return (
    <>
      {spots.length > 0 && (
        <div role="group" aria-label="Show photos of" className="mb-4 flex flex-wrap gap-2">
          {[null, ...spots].map((name) => (
            <button
              key={name ?? ''} type="button" onClick={() => { setSpot(name); setAll(false) }} aria-pressed={spot === name}
              className="btn btn-soft btn-small aria-pressed:bg-brand-800 aria-pressed:text-surface"
            >
              {name ?? 'All photos'}
            </button>
          ))}
        </div>
      )}
      <ul ref={grid} className="grid grid-cols-3 gap-2 sm:gap-3">
        {shown.map((photo) => (
          <li key={photo.id}>
            <button type="button" onClick={() => setOpenId(photo.id)} aria-label={`Open photo: ${photo.caption}`} className="group relative block aspect-square w-full cursor-pointer overflow-hidden rounded-2xl bg-[#083a45] text-left text-white">
              <Image src={photo.url} alt={photo.caption} fill sizes="(min-width: 1024px) 260px, 33vw" className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent p-2 pt-8 sm:p-3 sm:pt-10">
                <span className="block truncate text-sm font-semibold">By {photo.author}</span>
                {photo.spot && <span className="hidden items-center gap-1 text-sm sm:flex"><Icon name="pin" className="size-4" /><span className="truncate">{photo.spot}</span></span>}
              </span>
            </button>
          </li>
        ))}
        {folded && (
          <li>
            <button type="button" onClick={() => fold(false)} aria-label={`Show ${left} more photos`} className="relative block aspect-square w-full cursor-pointer overflow-hidden rounded-2xl bg-black">
              <Image src={matching[TILES - 1].url} alt="" fill sizes="(min-width: 1024px) 240px, 33vw" className="object-cover opacity-40" />
              <span className="absolute inset-0 flex items-center justify-center flex-col text-3xl font-bold text-white sm:text-4xl">+{left}<span className="text-sm font-semibold">See all</span></span>
            </button>
          </li>
        )}
      </ul>
      {all && matching.length > TILES && (
        <button type="button" onClick={() => fold(true)} className="btn btn-secondary mt-4">Show fewer</button>
      )}

      <PhotoDialog
        photos={matching.map((photo) => ({ ...photo, details: `By ${photo.author}, ${photo.date}${photo.spot ? `, ${photo.spot}` : ''}` }))}
        openId={openId} onChange={setOpenId}
      />
    </>
  )
}
