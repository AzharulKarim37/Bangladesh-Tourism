'use client'

import Image from 'next/image'
import Link from 'next/link'
import { createContext, useContext, useMemo, useRef, useState } from 'react'
import CoverArt from './CoverArt'
import FoodList from './FoodList'
import Icon from './Icon'
import Map from './Map'
import { canBook, formatDistance, nearestStays, nightlyPrice } from '@/lib/stays'

const SpotContext = createContext(null)

function SpotPhotos({ spot, category, onLeave }) {
  const [shown, setShown] = useState(0)
  const photo = spot.photos[shown]
  if (!photo) {
    return (
      <div>
        <div aria-hidden="true" className="aspect-[3/2] overflow-hidden rounded-2xl"><CoverArt category={category} seed={spot.id} /></div>
        <p className="mt-2 text-sm">
          No photos of this spot yet. <a href="#visitor-photos" onClick={onLeave} className="btn btn-soft btn-small">Share yours</a>
        </p>
      </div>
    )
  }
  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-black">
        <Image key={photo.url} src={photo.url} alt={photo.text} fill sizes="(min-width: 768px) 480px, 100vw" className="object-contain" />
      </div>
      <p className="mt-2 break-words text-sm">{photo.text}{photo.credit && <span className="text-brand-900/75"> ({photo.credit})</span>}</p>
      {spot.photos.length > 1 && (
        <ul aria-label="Photos of this spot" className="-mx-1 mt-2 flex gap-2 overflow-x-auto p-1">
          {spot.photos.map(({ id, url, text }, index) => (
            <li key={id} className="shrink-0">
              <button
                type="button" onClick={() => setShown(index)} aria-label={`Show photo: ${text}`} aria-pressed={index === shown}
                className="relative block size-16 cursor-pointer overflow-hidden rounded-lg border-2 border-transparent aria-pressed:border-bloom-600"
              >
                <Image src={url} alt="" fill sizes="64px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function SpotPanel({ spot, place, stays, close }) {
  const nearby = spot.onMap ? nearestStays(stays, spot).filter(({ distance }) => distance !== null).slice(0, 3) : []
  const foods = spot.foods.length > 0 ? spot.foods : place.foods
  const heading = 'mb-2 text-xl font-bold'
  return (
    <>
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-brand-100 bg-surface px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 id="spot-title" className="break-words text-2xl font-bold sm:text-3xl">{spot.name}</h2>
          <p className="flex items-center gap-1 text-sm text-brand-900/75"><Icon name="pin" className="size-4" />{place.name}</p>
        </div>
        <button type="button" onClick={close} className="btn btn-primary btn-small">Close</button>
      </div>
      <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-2">
        <SpotPhotos spot={spot} category={place.category} onLeave={close} />
        <div className="min-w-0 space-y-6">
          {spot.description && <p className="whitespace-pre-line break-words">{spot.description}</p>}
          {(spot.openingHours || spot.entryFee) && (
            <dl className="grid gap-3 sm:grid-cols-2">
              {[['Opening hours', spot.openingHours], ['Entry fee', spot.entryFee]].filter(([, value]) => value).map(([label, value]) => (
                <div key={label} className="rounded-xl bg-brand-50 p-3">
                  <dt className="text-sm text-brand-900/75">{label}</dt>
                  <dd className="break-words font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <section>
            <h3 className={heading}>{spot.foods.length > 0 || !foods.length ? 'Famous food here' : `Famous food in ${place.name}`}</h3>
            {foods.length > 0 ? <FoodList foods={foods} /> : <p>No food has been added yet.</p>}
          </section>
          {nearby.length > 0 && (
            <section>
              <h3 className={heading}>Nearest places to stay</h3>
              <ul className="divide-y divide-brand-100">
                {nearby.map((stay) => (
                  <li key={stay.id} className="flex justify-between gap-4 py-2">
                    <span className="min-w-0 break-words font-medium">{stay.name}</span>
                    <span className="shrink-0 text-right text-sm">{formatDistance(stay.distance)}<br />{nightlyPrice(stay)}
                      {canBook(stay) && <><br /><Link href={`/hotels/${stay.id}`} aria-label={`See the rooms of ${stay.name}`} className="btn btn-primary btn-small mt-1">See rooms</Link></>}
                      {stay.website && !stay.is_partner && <><br /><a href={stay.website} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Book ${stay.name} on its website (opens in a new tab)`} className="btn btn-soft btn-small mt-1">Book on hotel website</a></>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="flex flex-wrap gap-3">
            {spot.onMap && (
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${spot.latitude},${spot.longitude}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Directions</a>
            )}
            <a href="#stays" onClick={close} className="btn btn-secondary">See all hotels</a>
          </div>
        </div>
      </div>
    </>
  )
}

// Lets the list and the map on a destination page open the same panel.
// spots: from spotDetails(), place: { name, category, foods }
export function SpotProvider({ spots, place, stays, children }) {
  const [openId, setOpenId] = useState(null)
  const dialog = useRef(null)
  const spot = spots.find(({ id }) => id === openId)
  const value = useMemo(() => ({
    spots,
    open(id) {
      setOpenId(id)
      dialog.current.showModal()
      dialog.current.scrollTop = 0
    },
  }), [spots])

  return (
    <SpotContext value={value}>
      {children}
      <dialog
        ref={dialog} onClose={() => setOpenId(null)} aria-labelledby="spot-title"
        onClick={(event) => { if (event.target === dialog.current) dialog.current.close() }}
        className="spot-panel outline-none fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-surface text-brand-950 shadow-lift backdrop:bg-black/70 md:inset-0 md:m-auto md:h-fit md:w-[min(60rem,calc(100vw-3rem))] md:rounded-3xl"
      >
        {spot && <SpotPanel key={spot.id} spot={spot} place={place} stays={stays} close={() => dialog.current.close()} />}
      </dialog>
    </SpotContext>
  )
}

export function SpotList() {
  const { spots, open } = useContext(SpotContext)
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {spots.map(({ id, name, description, photos }) => (
        <li key={id}>
          <button type="button" onClick={() => open(id)} aria-haspopup="dialog" className="card card-link flex h-full w-full cursor-pointer items-center gap-3 p-3 text-left">
            <span className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-50 text-bloom-600">
              {photos[0] ? <Image src={photos[0].url} alt="" fill sizes="64px" className="object-cover" /> : <Icon name="pin" className="size-7" />}
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block break-words font-semibold">{name}</strong>
              <span className="line-clamp-2 break-words text-sm text-brand-900/75">{description || 'Photos, food and details'}</span>
            </span>
            <Icon name="arrow" className="size-5 text-brand-800" />
          </button>
        </li>
      ))}
    </ul>
  )
}

export function SpotMap({ points }) {
  const { open } = useContext(SpotContext)
  return <Map points={points} onSpot={open} maxZoom={points.some(({ spotId }) => spotId) ? 15 : undefined} />
}
