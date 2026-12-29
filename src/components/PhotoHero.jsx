'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Icon from './Icon'
import PhotoDialog from './PhotoDialog'
import { stillMotion, watchMotion } from '@/lib/motion'

const SECONDS = 6
const SWIPE_PX = 40

const control = 'flex size-11 cursor-pointer items-center justify-center rounded-full text-white hover:bg-white/20 focus-visible:-outline-offset-3 focus-visible:outline-white'

// The top of a place page: its photos over the full width, with the name on them.
// They change by themselves until the visitor picks one, pauses, or prefers less motion. A photo opens large.
// photos: from slidesOf(), at least one. top: shown above the name. children: the buttons.
export default function PhotoHero({ photos, name, location, top, children }) {
  const [index, setIndex] = useState(0)
  const [seen, setSeen] = useState([0])
  const [choice, setChoice] = useState(null)
  const [held, setHeld] = useState(false)
  const [openId, setOpenId] = useState(null)
  const touch = useRef(null)
  const reduced = useSyncExternalStore(watchMotion, stillMotion, () => true)

  const many = photos.length > 1
  const playing = many && (choice ?? !reduced)
  const running = playing && !held && openId === null
  const current = photos[index]

  function go(to) {
    const next = (to + photos.length) % photos.length
    setIndex(next)
    setSeen((list) => (list.includes(next) ? list : [...list, next]))
  }
  function pick(to) {
    setChoice(false)
    go(to)
  }

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => go(index + 1), SECONDS * 1000)
    return () => clearTimeout(timer)
  })

  function handleKey(event) {
    if (!many || openId !== null) return
    if (event.key === 'ArrowRight') pick(index + 1)
    if (event.key === 'ArrowLeft') pick(index - 1)
  }
  function handleTouchEnd(event) {
    const start = touch.current
    touch.current = null
    if (!many || !start || openId !== null) return
    const x = event.changedTouches[0].clientX - start.x
    const y = event.changedTouches[0].clientY - start.y
    if (Math.abs(x) < SWIPE_PX || Math.abs(x) < Math.abs(y)) return
    event.preventDefault()
    pick(index + (x < 0 ? 1 : -1))
  }

  return (
    <>
      <section
        aria-label={`Photos of ${name}`} aria-roledescription={many ? 'slideshow' : undefined} onKeyDown={handleKey}
        className="bleed isolate -mt-8 grid grid-cols-1 grid-rows-[30rem_auto] sm:h-[calc(100svh-9rem)] sm:max-h-[46rem] sm:min-h-[36rem] sm:grid-rows-[1fr_auto]"
      >
        <div
          className="relative col-start-1 row-start-1 touch-pan-y overflow-hidden bg-[#083a45] sm:row-end-3"
          onTouchStart={({ touches }) => { touch.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null }}
          onTouchEnd={handleTouchEnd}
        >
          <button
            type="button" onClick={() => setOpenId(current.id)} aria-label={`Open photo: ${current.caption}`}
            onFocus={({ target }) => setHeld(target.matches(':focus-visible'))} onBlur={() => setHeld(false)}
            className="absolute inset-0 cursor-zoom-in focus-visible:outline-4 focus-visible:-outline-offset-8 focus-visible:outline-white"
          >
            {/* The next photo loads early, so it does not appear half finished. */}
            {photos.map((photo, i) => (seen.includes(i) || i === (index + 1) % photos.length) && (
              <Image
                key={photo.id} src={photo.url} alt={i === index ? photo.caption : ''} fill preload={i === 0} sizes="100vw"
                className={`object-cover motion-safe:[transition:opacity_1s,scale_5s_ease-out] ${i === index ? 'opacity-100' : 'opacity-0'} ${i === index && many ? 'motion-safe:scale-105' : ''}`}
              />
            ))}
            {/* Shade behind the text only, dark enough for white letters on a white photo. */}
            <span className="absolute inset-0 bg-linear-to-t from-black/80 via-black/45 via-35% to-transparent to-70%" />
            <span className="absolute inset-0 hidden bg-linear-to-r from-black/40 to-transparent to-60% sm:block" />
          </button>
        </div>

        <div className="wrap pointer-events-none z-10 col-start-1 row-start-1 flex flex-col justify-between gap-6 pb-5 pt-8 *:pointer-events-none [&_:is(a,button)]:pointer-events-auto">
          <div>{top}</div>
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div className="min-w-0 max-w-3xl text-white">
              <h1 className="break-words text-4xl font-bold text-white drop-shadow-lg sm:text-6xl">{name}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-lg font-medium drop-shadow"><Icon name="pin" />{location}</p>
            </div>
            <div className="w-full sm:w-72">
              {photos.some(({ credit }) => credit) && (
                <p className="mb-1 flex min-h-7 text-sm text-white sm:justify-end">
                  {current.credit && <span className="truncate rounded-full bg-black/55 px-3 py-1">Photo: {current.credit}</span>}
                </p>
              )}
              {many && (
                <>
                  <ul className="flex gap-1.5">
                    {photos.map((photo, i) => (
                      <li key={photo.id} className="flex-1">
                        <button type="button" onClick={() => pick(i)} aria-label={`Show photo ${i + 1}: ${photo.caption}`} aria-current={i === index ? 'true' : undefined} className="group block w-full cursor-pointer py-2.5 focus-visible:outline-white">
                          <span className="block h-1 overflow-hidden rounded-full bg-white/40 group-hover:bg-white/70">
                            {i === index && <span className={`block h-full rounded-full bg-sun-400 ${running ? 'slide-line' : ''}`} />}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between rounded-full bg-black/55 p-1 backdrop-blur-sm">
                    <button type="button" onClick={() => setChoice(!playing)} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} className={control}><Icon name={playing ? 'pause' : 'play'} /></button>
                    <button type="button" onClick={() => pick(index - 1)} aria-label="Previous photo" className={control}><Icon name="arrow" className="size-5 rotate-180" /></button>
                    <p aria-live={playing ? 'off' : 'polite'} className="min-w-12 text-center font-semibold tabular-nums text-white"><span className="sr-only">Photo </span>{index + 1} / {photos.length}</p>
                    <button type="button" onClick={() => pick(index + 1)} aria-label="Next photo" className={control}><Icon name="arrow" /></button>
                    <button type="button" onClick={() => setOpenId(current.id)} aria-label="Open this photo large" className={control}><Icon name="expand" /></button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="wrap z-10 col-start-1 row-start-2 flex flex-wrap gap-3 pb-6 pt-5 sm:pointer-events-none sm:pt-0 sm:*:pointer-events-auto">{children}</div>
      </section>
      <PhotoDialog photos={photos} openId={openId} onChange={(id) => {
        setOpenId(id)
        // After closing, the slideshow stays at the photo that was open.
        if (id !== null) pick(photos.findIndex((photo) => photo.id === id))
      }} />
    </>
  )
}
