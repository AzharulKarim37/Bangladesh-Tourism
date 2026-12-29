import Link from 'next/link'
import { notFound } from 'next/navigation'
import PrintButton from '@/components/PrintButton'
import TripPlan from '@/components/TripPlan'
import { getTrip } from '@/lib/trips'
import { requireUser } from '@/lib/user'

// Browsers suggest the page title as the name of the PDF.
export async function generateMetadata({ params }) {
  const trip = await getTrip((await params).id)
  return { title: trip?.title ?? 'Trip plan' }
}

export default async function PrintTripPage({ params }) {
  const { id } = await params
  await requireUser(`/trips/${encodeURIComponent(id)}/print`)
  const trip = await getTrip(id)
  if (!trip) notFound()

  return (
    <>
      <div className="mx-auto mb-6 max-w-[42.5rem] print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/trips/${trip.id}`} className="btn btn-soft btn-small"><span aria-hidden="true">←</span> Back to the trip</Link>
          <PrintButton />
        </div>
        <p className="mt-2 text-sm text-brand-900/75">Wait until the map has loaded. To get a file, choose “Save as PDF” as the printer.</p>
      </div>
      <TripPlan trip={trip} roadUrl={`/trips/${trip.id}/road`} />
    </>
  )
}
