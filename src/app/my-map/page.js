import Link from 'next/link'
import DestinationCard from '@/components/DestinationCard'
import PageHeader from '@/components/PageHeader'
import VisitedMap from '@/components/VisitedMap'
import { getDestinations } from '@/lib/destinations'
import { districtSlug, isDistrict } from '@/lib/districts'
import { requireUser } from '@/lib/user'
import { getActivity, getVisitedDistricts } from '@/lib/visited'

export const metadata = { title: 'My map' }

const SUGGESTIONS = 3

// Popular places in districts the user has not visited, at most one per district.
function placesToExplore(destinations, visited) {
  const used = new Set(visited)
  return destinations
    .toSorted((a, b) => b.favorite_count - a.favorite_count)
    .filter((place) => {
      const slug = districtSlug(place.district)
      if (!isDistrict(slug) || used.has(slug)) return false
      used.add(slug)
      return true
    })
    .slice(0, SUGGESTIONS)
}

export default async function MyMapPage() {
  const user = await requireUser('/my-map')
  const [visited, activity, destinations] = await Promise.all([
    getVisitedDistricts(), getActivity(user.id), getDestinations(),
  ])
  const cards = [
    ['/trips', 'My trips', activity.trips],
    ['/bookings', 'Bookings', activity.bookings],
    ['/favorites', 'Favorites', activity.favorites],
    ['/my-photos', 'My photos', activity.photos],
  ]
  const next = visited ? placesToExplore(destinations, visited) : []

  return (
    <>
      <PageHeader title="My Bangladesh" intro="Mark the districts you have visited and watch your map fill up. Only you can see it." />
      <ul className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map(([href, label, count]) => (
          <li key={href} className="card card-link relative p-3 text-center sm:p-4">
            <span className="block text-3xl font-bold">{count}</span>
            <Link href={href} className="font-semibold after:absolute after:inset-0">{label}</Link>
          </li>
        ))}
      </ul>
      {visited
        ? <VisitedMap initial={visited} />
        : <p className="panel p-4">The map is not available yet. Please try again later.</p>}
      {next.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-2xl font-bold">Where to go next</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {next.map((place) => <DestinationCard key={place.id} place={place} />)}
          </ul>
        </section>
      )}
    </>
  )
}
