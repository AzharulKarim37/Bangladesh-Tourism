import Link from 'next/link'
import { taka } from '@/lib/format'
import { amountOf, payStage } from '@/lib/payments'
import { StatusBadge } from './BookingSummary'
import Icon from './Icon'

// The visitor's own bookings at this hotel, shown above the rooms.
export default function MyStays({ bookings }) {
  if (!bookings.length) return null
  return (
    <section id="my-booking" className="mt-10 scroll-mt-8 rounded-2xl border-2 border-brand-700 bg-brand-50 p-5">
      <h2 className="flex items-center gap-2 text-2xl font-bold"><Icon name="bed" />{bookings.length === 1 ? 'Your booking at this hotel' : 'Your bookings at this hotel'}</h2>
      <ul className="mt-4 grid gap-4 lg:grid-cols-2">
        {bookings.map((booking) => {
          const unpaid = payStage(booking) === 'unpaid'
          return (
            <li key={booking.id} className="card min-w-0 space-y-2 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="min-w-0 break-words text-lg font-semibold">{booking.room}</h3>
                <StatusBadge booking={booking} />
              </div>
              {booking.room_numbers && <p className="font-medium">Room number {booking.room_numbers}</p>}
              <p>{booking.details}</p>
              <p className="text-sm text-brand-900/75">Booking number {booking.number}</p>
              <Link href={`/bookings/${booking.id}`} className={`btn btn-small ${unpaid ? 'btn-primary' : 'btn-secondary'}`}>
                {unpaid ? `Pay ${taka(amountOf(booking, 'advance'))} now` : 'See your booking'}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
