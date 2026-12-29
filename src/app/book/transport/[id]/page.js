import Link from 'next/link'
import { notFound } from 'next/navigation'
import BookingForm from '@/components/BookingForm'
import { MAX_PEOPLE, today } from '@/lib/booking-rules'
import { taka, transportModes } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Book transport' }

export default async function BookTransportPage({ params }) {
  const { id } = await params
  if (!/^\d{1,15}$/.test(id)) notFound()
  await requireUser(`/book/transport/${id}`)

  const supabase = await createClient()
  const { data: option, error } = await supabase
    .from('transport_options').select('*, destination:destinations!inner (name, slug, is_published)')
    .eq('id', id).eq('is_active', true).neq('status', 'cancelled').eq('destination.is_published', true).maybeSingle()
  if (error) throw new Error(`Could not load the listing: ${error.message}`)
  if (!option) notFound()

  const fields = [
    { name: 'travel_date', label: 'Travel date', type: 'date', min: today() },
    { name: 'seats', label: 'Seats', type: 'number', min: 1, max: MAX_PEOPLE },
    { name: 'contact_phone', label: 'Your phone number', type: 'tel', autoComplete: 'tel', wide: true },
  ]

  return (
    <div className="max-w-xl">
      <Link href={`/destinations/${option.destination.slug}`} className="btn btn-soft btn-small">{option.destination.name}</Link>
      <h1 className="mt-3 page-title">{transportModes[option.mode]}: {option.operator}</h1>
      <p className="mb-6 text-brand-900/75">
        {option.origin} to {option.destination.name}
        {option.departure_time && `, departs ${option.departure_time.slice(0, 5)}`}, {taka(option.fare_bdt)} per seat
      </p>
      <BookingForm optionId={option.id} price={option.fare_bdt} fields={fields} values={{ seats: 1 }} />
    </div>
  )
}
