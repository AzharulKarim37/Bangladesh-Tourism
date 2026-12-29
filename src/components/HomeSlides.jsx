'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState, useSyncExternalStore } from 'react'
import Icon from './Icon'
import { stillMotion, watchMotion } from '@/lib/motion'

const SECONDS = 6
const control = 'flex size-10 cursor-pointer items-center justify-center rounded-full text-white hover:bg-white/20 focus-visible:outline-white'

// The photos behind the title of the home page. They change by themselves until the visitor pauses or prefers less motion.
// photos: [{ url, name, href, credit }], at least one. Without a name, only the credit is shown.
export default function HomeSlides({ photos, children }) {
  const [index, setIndex] = useState(0)
  const [seen, setSeen] = useState([0])
  const [choice, setChoice] = useState(null)
  const [held, setHeld] = useState(false)
  const still = useSyncExternalStore(watchMotion, stillMotion, () => true)
  const playing = photos.length > 1 && (choice ?? !still)
  const current = photos[index]

  function go(to) {
    const next = (to + photos.length) % photos.length
    setIndex(next)
    setSeen((list) => (list.includes(next) ? list : [...list, next]))
  }

  useEffect(() => {
    if (!playing || held) return
    const timer = setTimeout(() => go(index + 1), SECONDS * 1000)
    return () => clearTimeout(timer)
  })

  return (
    <section
      aria-label="Welcome"
      className="bleed relative isolate -mt-8 flex min-h-[28rem] flex-col justify-center overflow-hidden bg-[#083a45] sm:min-h-[36rem]"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        {/* The next photo loads early, so it does not appear half finished. */}
        {photos.map((photo, i) => (seen.includes(i) || i === (index + 1) % photos.length) && (
          <Image
            key={photo.url} src={photo.url} alt="" fill preload={i === 0} sizes="100vw"
            className={`object-cover motion-safe:transition-opacity motion-safe:duration-1000 ${i === index ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
        <div className="absolute inset-0 bg-black/40 sm:bg-black/15" />
        <div className="absolute inset-0 bg-linear-to-r from-black/70 via-black/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/60 to-transparent" />
      </div>

      <div className="wrap pb-40 pt-10 sm:pb-32">{children}</div>

      <div className="absolute inset-x-0 bottom-28 sm:bottom-20">
        <div className="wrap flex items-end justify-between gap-4 text-white">
          <p className="min-w-0 text-sm" onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
            {current.name && (
              <Link href={current.href} className="flex w-fit items-center gap-1.5 rounded text-base font-semibold hover:underline focus-visible:outline-white">
                <Icon name="pin" />{current.name}
              </Link>
            )}
            {current.credit && <span className="block truncate">Photo: {current.credit}</span>}
          </p>
          {photos.length > 1 && (
            <div role="group" aria-label="Cover photos" className="flex shrink-0 items-center rounded-full bg-black/55 p-1">
              <button type="button" onClick={() => go(index - 1)} aria-label="Previous photo" className={control}><Icon name="arrow" className="size-5 rotate-180" /></button>
              <button type="button" onClick={() => setChoice(!playing)} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} className={control}><Icon name={playing ? 'pause' : 'play'} /></button>
              <button type="button" onClick={() => go(index + 1)} aria-label="Next photo" className={control}><Icon name="arrow" /></button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
