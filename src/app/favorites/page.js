import Link from 'next/link'
import DestinationCard from '@/components/DestinationCard'
import PageHeader from '@/components/PageHeader'
import { getDestinations } from '@/lib/destinations'
import { getFavoriteIds } from '@/lib/favorites'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'My favorites' }

export default async function FavoritesPage() {
  await requireUser('/favorites')
  const [ids, destinations] = await Promise.all([getFavoriteIds(), getDestinations()])
  // Skips places that are no longer published.
  const places = ids.map((id) => destinations.find((place) => place.id === id)).filter(Boolean)

  return (
    <>
      <PageHeader title="My favorites" intro="The places you saved for later." />
      {places.length === 0 ? (
        <p>
          You have not saved any places yet.{' '}
          <Link href="/" className="btn btn-soft btn-small">Explore destinations</Link>
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((place) => <DestinationCard key={place.id} place={place} />)}
        </ul>
      )}
    </>
  )
}
