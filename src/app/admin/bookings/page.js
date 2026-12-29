import BookingDesk from '@/components/admin/BookingDesk'
import BookingDecision from '@/components/admin/BookingDecision'
import { StatusTabs, readStatus } from '@/components/admin/Moderation'
import AdminsOnly from '@/components/AdminsOnly'
import BookingSummary from '@/components/BookingSummary'
import { today } from '@/lib/booking-rules'
import { getBookings } from '@/lib/bookings'
import { formatDate } from '@/lib/format'
import { isPaid, needsRefund, payStage } from '@/lib/payments'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Manage bookings' }

const tabs = { pending: 'To confirm', confirmed: 'Confirmed', rejected: 'Declined', cancelled: 'Cancelled' }

export default async function AdminBookingsPage({ searchParams }) {
  const user = await requireUser('/admin/bookings')
  if (user.role !== 'admin') return <AdminsOnly />

  const status = readStatus(await searchParams, tabs)
  // Payments that wait for a check, and refunds, come first.
  const toCheck = (booking) => Number(booking.payments?.some((payment) => payment.status === 'sent') || (booking.payments && needsRefund(booking)) || false)
  const bookings = (await getBookings({ status })).filter((booking) => payStage(booking) !== 'lapsed').toSorted((a, b) => toCheck(b) - toCheck(a))

  // A room is booked by its payment, not by an answer.
  const canConfirm = (booking) => !booking.room_id || booking.walk_in || (isPaid(booking, 'advance') && !booking.refunded_at)

  return (
    <div className="max-w-3xl">
      <h1 className="mb-4 page-title">Bookings</h1>
      <StatusTabs path="/admin/bookings" status={status} tabs={tabs} />
      {bookings.length === 0 ? <p>No bookings here.</p> : (
        <ul className="space-y-4">
          {bookings.map((booking) => (
            <li key={`${booking.kind}-${booking.id}`} className="card p-4">
              <BookingSummary booking={booking} />
              <p className="mt-2 text-sm">
                {booking.walk_in ? 'Booked at the desk by' : 'Requested by'} {booking.customer.name} on {formatDate(booking.created_at)}
                {booking.contact_phone && <>, <a href={`tel:${booking.contact_phone.replace(/[^\d+]/g, '')}`} className="btn btn-soft btn-small">{booking.contact_phone}</a></>}
              </p>
              <BookingDesk booking={booking} today={today()} />
              {status !== 'cancelled' && !booking.checked_in_at && !booking.no_show_at && (canConfirm(booking) || status !== 'rejected') && <BookingDecision canConfirm={canConfirm(booking)} kind={booking.kind} id={booking.id} status={status} note={booking.admin_note} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
