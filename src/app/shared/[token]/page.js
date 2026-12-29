import Link from 'next/link'
import { notFound } from 'next/navigation'
import PrintButton from '@/components/PrintButton'
import TripPlan from '@/components/TripPlan'
import { getSharedTrip } from '@/lib/trips'

export async function generateMetadata({ params }) {
  const trip = await getSharedTrip((await params).token)
  return {
    title: trip?.title ?? 'Shared trip',
    description: 'A trip plan for Bangladesh, with a map, the days and an estimated budget.',
    robots: { index: false, follow: false }, // The link is private, so search engines must not list it.
  }
}

export default async function SharedTripPage({ params }) {
  const { token } = await params
  const trip = await getSharedTrip(token)
  if (!trip) notFound()

  return (
    <>
      <div className="panel mx-auto mb-6 flex max-w-[42.5rem] flex-wrap items-center justify-between gap-3 p-4 print:hidden">
        <p className="font-medium">This trip plan was shared with you.</p>
        <div className="flex flex-wrap gap-2">
          <PrintButton />
          <Link href="/trips/new" className="btn btn-secondary">Plan your own trip</Link>
        </div>
      </div>
      <TripPlan trip={trip} roadUrl={`/shared/${token}/road`} />
    </>
  )
}
