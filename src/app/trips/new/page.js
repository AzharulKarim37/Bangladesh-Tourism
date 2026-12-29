import { createTrip } from '../actions'
import DataForm from '@/components/DataForm'
import { getDestinations } from '@/lib/destinations'
import { getChosenStart } from '@/lib/start-choice'
import { findStart } from '@/lib/starts'
import { defaultTrip, tripFields } from '@/lib/trip-options'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Plan a trip' }

export default async function NewTripPage({ searchParams }) {
  const { place: slug, from } = await searchParams
  const query = new URLSearchParams(Object.entries({ place: slug, from }).filter(([, value]) => typeof value === 'string'))
  await requireUser(query.size ? `/trips/new?${query}` : '/trips/new')
  const start = findStart(await getChosenStart(from))
  const place = (await getDestinations()).find((destination) => destination.slug === slug)

  return (
    <div className="max-w-2xl">
      <h1 className="mb-2 page-title">{place ? `Plan a trip to ${place.name}` : 'Plan a trip'}</h1>
      <p className="mb-6 text-brand-900/75">Next, you can add places to each day and see the estimated budget.</p>
      <DataForm
        action={createTrip.bind(null, place?.id ?? null)}
        fields={tripFields}
        values={{ ...defaultTrip, start_point: start.slug, title: place ? `Trip to ${place.name}` : '' }}
        idPrefix="trip"
        submitLabel="Create trip"
      />
    </div>
  )
}
