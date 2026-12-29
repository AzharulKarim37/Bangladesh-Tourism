import Form from 'next/form'
import Link from 'next/link'
import { Suspense } from 'react'
import { saveRecord } from '../actions'
import { accommodationFields } from '@/components/admin/fields'
import AdminsOnly from '@/components/AdminsOnly'
import DataForm from '@/components/DataForm'
import Select from '@/components/Select'
import { readFilters } from '@/lib/explore'
import { findHotels } from '@/lib/hotel-search'
import { formatDistance, spotsOf, stayKind } from '@/lib/stays'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Add hotels' }

const distances = [['1', 'Within 1 km'], ['2', 'Within 2 km'], ['5', 'Within 5 km'], ['10', 'Within 10 km'], ['20', 'Within 20 km']]
const MAX_SHOWN = 40

async function Results({ place, spot, km }) {
  const hotels = await findHotels(spot, km)
  if (!hotels) {
    return <p role="status" className="rounded-xl bg-amber-100 p-3 text-amber-900">The hotel search is not available right now. Try again in a minute, or add the hotel yourself.</p>
  }
  const added = new Set(place.accommodations.map(({ name }) => name.toLowerCase()))
  const found = hotels.filter(({ name }) => !added.has(name.toLowerCase()))
  if (!found.length) return <p role="status">No new hotels were found here. Try a longer distance, or add the hotel yourself.</p>

  return (
    <>
      <p role="status" className="mb-3 text-sm text-brand-900/75">
        {found.length} found near {spot.name}{found.length > MAX_SHOWN && `. The nearest ${MAX_SHOWN} are shown`}. Data from{' '}
        <a href="https://www.openstreetmap.org/copyright" className="underline">OpenStreetMap</a>.
      </p>
      <ul className="divide-y divide-brand-100 card">
        {found.slice(0, MAX_SHOWN).map((hotel) => (
          <li key={hotel.id}>
            <details>
              <summary className="cursor-pointer p-4 font-medium">
                {hotel.name}
                <span className="block text-sm font-normal text-brand-900/75">{stayKind(hotel)}, {formatDistance(hotel.distance)} from {spot.name}</span>
              </summary>
              <div className="px-4 pb-4">
                <DataForm
                  action={saveRecord.bind(null, 'accommodations', null, place.id)} fields={accommodationFields}
                  values={{ ...hotel, is_active: true }} idPrefix={hotel.id} center={{ latitude: spot.latitude, longitude: spot.longitude }} submitLabel="Add this hotel"
                />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  )
}

export default async function AdminHotelsPage({ searchParams }) {
  const user = await requireUser('/admin/hotels')
  if (user.role !== 'admin') return <AdminsOnly />

  const filters = readFilters(await searchParams, ['place', 'spot', 'km'])
  const supabase = await createClient()
  const { data: places, error } = await supabase.from('destinations')
    .select('id, name, slug, latitude, longitude, attractions (id, name, latitude, longitude), accommodations (id, name)')
    .order('name').order('name', { referencedTable: 'attractions' })
  if (error) throw new Error(`Could not load the destinations: ${error.message}`)

  const place = places.find(({ slug }) => slug === filters.place)
  const spots = place ? spotsOf(place) : []
  const spot = spots.find(({ id }) => id === filters.spot) ?? spots[0]
  const km = distances.some(([value]) => value === filters.km) ? filters.km : '2'

  return (
    <>
      <h1 className="page-title">Hotels and resorts</h1>
      <p className="mb-6 mt-1 text-brand-900/75">Find real hotels near a place and add them. Check the stars, price and phone number with the hotel first.</p>

      <Form key={JSON.stringify(filters)} action="/admin/hotels" className="mb-6 grid items-end gap-4 panel p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
        <Select name="place" label="Destination" anyLabel="Choose…" value={place?.slug ?? ''} options={places.map(({ slug, name }) => [slug, name])} />
        {place && <Select name="spot" label="Near" value={spot.id} options={spots.map(({ id, name }) => [id, name])} />}
        <Select name="km" label="Distance" value={km} options={distances} />
        <button className="btn btn-primary justify-self-start">Find hotels</button>
      </Form>

      {place && (
        <>
          <div className="mb-6 flex flex-wrap gap-3">
            <Link href={`/admin/destinations/${place.id}#accommodations`} className="btn btn-secondary">
              Edit or add by hand ({place.accommodations.length} added)
            </Link>
            <Link href={`/admin/destinations/${place.id}#attractions`} className="btn btn-secondary">Add a beach or spot</Link>
          </div>
          <Suspense key={`${place.id} ${spot.id} ${km}`} fallback={<p role="status">Searching for hotels…</p>}>
            <Results place={place} spot={spot} km={Number(km)} />
          </Suspense>
        </>
      )}
    </>
  )
}
