'use client'

import Image from 'next/image'
import { useState } from 'react'
import Icon from './Icon'
import PhotoDialog from './PhotoDialog'

const TILES = 5

// One large photo with smaller ones beside it. The last tile shows how many more there are. All of them open large.
// photos: from galleryOf(), at least two.
export default function PhotoMosaic({ photos }) {
  const [openId, setOpenId] = useState(null)
  const shown = photos.slice(0, TILES)
  const left = photos.length - shown.length

  // Fewer photos get wider tiles, so the block never has a hole.
  const shape = (index) => {
    if (shown.length === 2) return 'col-span-2 aspect-[3/2] sm:row-span-2 sm:aspect-auto'
    if (index === 0) return 'col-span-2 aspect-[3/2] sm:row-span-2 sm:aspect-auto'
    if (shown.length === 3) return 'aspect-square sm:col-span-2 sm:aspect-auto'
    if (shown.length === 4 && index === 1) return 'col-span-2 aspect-[2/1] sm:aspect-auto'
    return 'aspect-square sm:aspect-auto'
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 overflow-hidden rounded-3xl sm:aspect-[2/1] sm:grid-cols-4 sm:grid-rows-2">
        {shown.map((photo, index) => {
          const more = left > 0 && index === TILES - 1
          return (
            <li key={photo.id} className={shape(index)}>
              <button
                type="button" onClick={() => setOpenId(photo.id)} aria-label={more ? `Show ${left} more photos` : `Open photo: ${photo.caption}`}
                className="group relative block size-full cursor-pointer overflow-hidden bg-brand-50 focus-visible:-outline-offset-4 focus-visible:outline-white"
              >
                <Image
                  src={photo.url} alt="" fill sizes={index === 0 ? '(min-width: 1024px) 420px, 100vw' : '(min-width: 1024px) 210px, 50vw'}
                  className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
                {more && <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-3xl font-bold text-white">+{left}</span>}
              </button>
            </li>
          )
        })}
      </ul>
      <button type="button" onClick={() => setOpenId(photos[0].id)} className="btn btn-secondary mt-4"><Icon name="photo" />See all {photos.length} photos</button>
      <PhotoDialog photos={photos} openId={openId} onChange={setOpenId} />
    </>
  )
}
