import Link from 'next/link'
import EmptyState from '@/components/EmptyState'
import PageHeader from '@/components/PageHeader'
import { formatDay } from '@/lib/format'
import { getTrips } from '@/lib/trips'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'My trips' }

export default async function TripsPage() {
  await requireUser('/trips')
  const trips = await getTrips()

  return (
    <>
      <PageHeader title="My trips" intro="Plan each day, see the route and know what it costs.">
        <Link href="/trips/new" className="btn btn-primary">Plan a trip</Link>
      </PageHeader>
      {trips.length === 0 ? <EmptyState art="hills"><p>You have not planned any trips yet.</p></EmptyState> : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => (
            <li key={trip.id} className="relative card p-4 card-link">
              <h2 className="break-words text-lg font-semibold">
                <Link href={`/trips/${trip.id}`} className="after:absolute after:inset-0">{trip.title}</Link>
              </h2>
              <p className="text-sm text-brand-900/75">
                {trip.start_date && `${formatDay(trip.start_date)}, `}
                {trip.days} {trip.days === 1 ? 'day' : 'days'}, {trip.travelers} {trip.travelers === 1 ? 'traveler' : 'travelers'}
              </p>
              <p className="mt-2 text-sm">{trip.placeCount === 0 ? 'No places yet' : `${trip.placeCount} ${trip.placeCount === 1 ? 'place' : 'places'}`}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
