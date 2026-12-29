'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import Facilities from './Facilities'
import Icon from './Icon'
import Map from './Map'
import RoadMap from './RoadMap'
import RoomArt from './RoomArt'
import { accommodationTypes } from '@/lib/format'
import { readFacilities } from '@/lib/rooms'
import { canBook, formatDistance, nearestStays, nightlyPrice, stayKind } from '@/lib/stays'

const FIRST_SHOWN = 8
const MORE = 12

// Opens the hotel in Google Maps, where visitors can see its photos, reviews and prices.
const googleMaps = (stay, district) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${stay.name}, ${district}, Bangladesh`)}`

function Choice({ id, label, value, onChange, options }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="w-full field">
        {options.map(([optionValue, text]) => <option key={optionValue} value={optionValue}>{text}</option>)}
      </select>
    </div>
  )
}

// A partner hotel stands out from the others, because its rooms can be booked here.
function PartnerRow({ stay, spot, onRoute }) {
  const facilities = readFacilities(stay.facilities).slice(0, 3)
  return (
    <li className="bg-sun-50 sm:grid sm:grid-cols-[14rem_1fr] dark:bg-brand-50">
      <div className="relative aspect-[2/1] overflow-hidden bg-brand-100 sm:aspect-auto sm:min-h-52">
        {stay.photo ? <Image src={stay.photo} alt="" fill sizes="(min-width: 640px) 14rem, 100vw" className="object-cover" /> : <RoomArt seed={stay.id} />}
      </div>
      <div className="flex min-w-0 flex-col p-4 sm:p-5">
        <p className="order-2 mt-2 break-words text-xl font-bold">{stay.name}</p>
        <p className="order-1"><span className="inline-flex items-center gap-1.5 rounded-full bg-sun-400 px-3 py-1 text-sm font-semibold text-ink"><Icon name="check" className="size-4" />Partner hotel</span></p>
        <p className="order-3 text-sm">
          {stay.stars && <span aria-hidden="true" className="text-bloom-600">{'★'.repeat(stay.stars)} </span>}
          {stayKind(stay)}{stay.distance !== null && <>, <span className="font-semibold text-brand-800">{formatDistance(stay.distance)} from {spot.name}</span></>}
        </p>
        {facilities.length > 0 && <div className="order-4 mt-3"><Facilities names={facilities} /></div>}
        <div className="order-5 mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
          <p className="text-lg font-bold">{nightlyPrice(stay)}</p>
          <div className="flex flex-wrap gap-2">
            {stay.distance !== null && <a href="#stay-map" onClick={onRoute} aria-label={`Show the way to ${stay.name}`} className="btn btn-secondary btn-small">Show the way</a>}
            <Link href={`/hotels/${stay.id}`} aria-label={`See the rooms of ${stay.name}`} className="btn btn-primary btn-small">See rooms and free days</Link>
          </div>
        </div>
      </div>
    </li>
  )
}

// Hotels and resorts sorted by distance from a spot the visitor chooses, on a map and in a list.
export default function NearestStays({ slug, district, spots, stays }) {
  const [spotId, setSpotId] = useState(spots[0].id)
  const [type, setType] = useState('')
  const [stars, setStars] = useState('')
  const [onlyWebsites, setOnlyWebsites] = useState(false)
  const [routeTo, setRouteTo] = useState(null)
  const [count, setCount] = useState(FIRST_SHOWN)

  const spot = spots.find(({ id }) => id === spotId) ?? spots[0]
  const found = useMemo(
    () => nearestStays(stays, spot).filter((stay) => (!type || stay.type === type) && (!stars || String(stay.stars) === stars) && (!onlyWebsites || stay.website || canBook(stay))),
    [stays, spot, type, stars, onlyWebsites],
  )
  const points = useMemo(() => [
    // Only hotels in the list below get a sign with the distance. The others are dots, so the map stays readable.
    ...found.map((stay, index) => ({ stay, listed: index < count })).filter(({ stay }) => stay.distance !== null).reverse().map(({ stay, listed }) => ({
      id: stay.id, name: stay.name, latitude: stay.latitude, longitude: stay.longitude,
      label: canBook(stay) ? `★ ${stay.name}, ${formatDistance(stay.distance)}` : listed ? formatDistance(stay.distance) : undefined, outside: !listed && !canBook(stay),
      note: `${stayKind(stay)}, ${formatDistance(stay.distance)} away. ${nightlyPrice(stay)}`,
      ...(canBook(stay) ? { href: `/hotels/${stay.id}`, linkText: 'See rooms' } : stay.website && { href: stay.website, linkText: 'Book on hotel website' }),
    })),
    { ...spot, note: 'Distances are measured from here', highlight: true },
  ], [found, spot, count])

  const target = found.find((stay) => stay.id === routeTo && stay.distance !== null)
  const located = stays.some((stay) => stay.latitude != null)
  const starOptions = [...new Set(stays.map((stay) => stay.stars).filter(Boolean))].sort((a, b) => b - a)
  const shown = found.slice(0, count)
  const anyFromMap = shown.some((stay) => stay.fromMap)

  return (
    <>
      <div className="mb-4 grid gap-4 panel p-4 sm:grid-cols-3">
        <Choice id="stay-spot" label="Near" value={spot.id} onChange={setSpotId} options={spots.map(({ id, name }) => [id, name])} />
        <Choice id="stay-type" label="Type" value={type} onChange={setType} options={[['', 'All types'], ...Object.entries(accommodationTypes)]} />
        <Choice id="stay-stars" label="Stars" value={stars} onChange={setStars} options={[['', 'Any rating'], ...starOptions.map((count) => [String(count), `${count} star`])]} />
        {stays.some((stay) => stay.website || canBook(stay)) && (
          <label className="flex cursor-pointer items-center gap-2 sm:col-span-3">
            <input type="checkbox" checked={onlyWebsites} onChange={(event) => setOnlyWebsites(event.target.checked)} className="size-4" />
            Only hotels I can book online
          </label>
        )}
      </div>

      {located && (
        <section id="stay-map" aria-label="Map of places to stay" className="mb-4 scroll-mt-16">
          {target ? (
            <>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{spot.name} to {target.name}</p>
                <button type="button" onClick={() => setRouteTo(null)} className="btn btn-soft btn-small">Show all on the map</button>
              </div>
              <RoadMap
                url={`/destinations/${slug}/stay-road?spot=${spot.id}&stay=${target.id}`}
                points={[{ ...spot, highlight: true }, { id: target.id, name: target.name, latitude: target.latitude, longitude: target.longitude, label: target.name }]}
                maxZoom={17}
                className="h-96"
              />
            </>
          ) : (
            <>
              <div className="isolate h-96 overflow-hidden card"><Map points={points} maxZoom={16} /></div>
              <p className="mt-2 text-sm text-brand-900/75">Distances from {spot.name}, in a straight line. Choose “Show the way” for the road.</p>
            </>
          )}
        </section>
      )}

      <p role="status" className="mb-2 text-sm text-brand-900/75">{found.length === 1 ? '1 place to stay' : `${found.length} places to stay`}</p>
      {found.length > 0 && (
        <ul className="divide-y divide-brand-100 overflow-hidden card">
          {shown.map((stay) => (canBook(stay) ? (
            <PartnerRow key={stay.id} stay={stay} spot={spot} onRoute={() => setRouteTo(stay.id)} />
          ) : (
            <li key={stay.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 p-4">
              <div className="min-w-0">
                <p className="break-words font-medium">{stay.name}</p>
                <p className="text-sm">
                  {stay.stars && <span aria-hidden="true" className="text-bloom-600">{'★'.repeat(stay.stars)} </span>}
                  {stayKind(stay)}
                </p>
                {stay.distance !== null && <p className="text-sm font-semibold text-brand-800">{formatDistance(stay.distance)} from {spot.name}</p>}
                {(stay.address || stay.phone) && <p className="text-sm text-brand-900/75">{[stay.address, stay.phone].filter(Boolean).join(', ')}</p>}
                {stay.description && <p className="text-sm text-brand-900/75">{stay.description}</p>}
              </div>
              <div className="sm:text-right">
                <p className={stay.fromMap ? 'text-sm text-brand-900/75' : ''}>{nightlyPrice(stay)}</p>
                <div className="mt-1.5 flex flex-wrap gap-2 sm:justify-end">
                  {stay.distance !== null && (
                    <a href="#stay-map" onClick={() => setRouteTo(stay.id)} aria-label={`Show the way to ${stay.name}`} className="btn btn-soft btn-small">Show the way</a>
                  )}
                  <a href={googleMaps(stay, district)} target="_blank" rel="noopener noreferrer" aria-label={`${stay.name} on Google Maps`} className="btn btn-soft btn-small">Google Maps</a>
                  {stay.website && (
                    <a href={stay.website} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Book ${stay.name} on its website (opens in a new tab)`} className="btn btn-primary btn-small">Book on hotel website</a>
                  )}
                </div>
              </div>
            </li>
          )))}
        </ul>
      )}
      {found.length > shown.length && (
        <button type="button" onClick={() => setCount(count + MORE)} className="btn btn-secondary mt-4">Show {Math.min(MORE, found.length - count)} more</button>
      )}
      {anyFromMap && (
        <p className="mt-3 text-sm text-brand-900/75">
          Hotels without a price come from <a href="https://www.openstreetmap.org/copyright" className="underline">OpenStreetMap</a>. We have not checked them, so contact the hotel before you go.
        </p>
      )}
    </>
  )
}
