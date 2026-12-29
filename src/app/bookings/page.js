import Link from 'next/link'
import { cancelBooking } from './actions'
import ActionButton from '@/components/ActionButton'
import BookingSummary from '@/components/BookingSummary'
import PageHeader from '@/components/PageHeader'
import { today } from '@/lib/booking-rules'
import { getBookings } from '@/lib/bookings'
import { taka } from '@/lib/format'
import { halfOf, paymentOf, payStage } from '@/lib/payments'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'My bookings' }

export default async function BookingsPage({ searchParams }) {
  const user = await requireUser('/bookings')
  const [{ sent }, bookings] = await Promise.all([searchParams, getBookings({ userId: user.id }).then((all) => all.filter((booking) => !booking.walk_in))])
  const canCancel = ({ status, date, checked_in_at: arrived, no_show_at: missed }) => !arrived && !missed && ['pending', 'confirmed'].includes(status) && date >= today()

  const canPay = (booking) => payStage(booking) === 'unpaid' || booking.status === 'confirmed' && !booking.checked_out_at && !booking.no_show_at && [undefined, 'refused'].includes(paymentOf(booking, 'advance')?.status)

  return (
    <>
      <PageHeader title="My bookings" intro="Your requests for rooms and transport, and our answers." />
      {sent && <p role="status" className="mb-6 rounded-xl bg-brand-50 p-3 text-brand-900">Your request was sent. You will see the answer here.</p>}
      {bookings.length === 0 ? <p>You have no bookings yet. Open a destination to book a stay or transport.</p> : (
        <ul className="space-y-4">
          {bookings.map((booking) => (
            <li key={`${booking.kind}-${booking.id}`} className="card p-4">
              <BookingSummary booking={booking} />
              {booking.admin_note && <p className="mt-2 break-words text-sm">Message: {booking.admin_note}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {booking.room_id && booking.payments && (
                  <Link href={`/bookings/${booking.id}`} className={`btn btn-small ${canPay(booking) ? 'btn-primary' : 'btn-secondary'}`}>{canPay(booking) ? `Pay ${taka(halfOf(booking.total_bdt, 'advance'))} now` : 'Payment, changes and details'}</Link>
                )}
                {/* Room bookings show the refund first, on their own page. */}
                {canCancel(booking) && !(booking.room_id && booking.extras) && <ActionButton danger action={cancelBooking.bind(null, booking.kind, booking.id)} confirm="Cancel this booking?">Cancel booking</ActionButton>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
