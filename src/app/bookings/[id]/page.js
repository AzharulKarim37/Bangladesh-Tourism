import Link from 'next/link'
import { notFound } from 'next/navigation'
import BookingSteps from '@/components/BookingSteps'
import CancelBooking from '@/components/CancelBooking'
import HoldTimer from '@/components/HoldTimer'
import NightList from '@/components/NightList'
import PaymentPanel from '@/components/PaymentPanel'
import { StatusBadge } from '@/components/BookingSummary'
import { today } from '@/lib/booking-rules'
import { getAccounts, getRoomBooking } from '@/lib/bookings'
import { formatDay, taka } from '@/lib/format'
import { amountReceived, canChange, payStage, refundOf } from '@/lib/payments'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Your room booking' }

function refundText({ refunded_at: done, refund_bdt: returned, refund_percent: percent, contact_phone: phone }, paid) {
  if (done) return `You paid ${taka(paid)}, and the hotel returned ${taka(returned)}.`
  if (percent === 0) return `You paid ${taka(paid)}. By the rule of the hotel, this is not returned.`
  if (percent == null) return `You paid ${taka(paid)}. We will call you on ${phone} about returning it.`
  return `You paid ${taka(paid)}, and you get ${taka(refundOf(paid, percent))} back. We will call you on ${phone} about it.`
}

// How long an unpaid room is still held.
function holdLeft(until) {
  if (!until) return null
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: 'numeric', minute: '2-digit', hour12: true, day: 'numeric', month: 'short' }).format(new Date(until))
  return { seconds: Math.max(0, Math.round((Date.parse(until) - Date.now()) / 1000)), until: time }
}

export default async function RoomBookingPage({ params, searchParams }) {
  const [{ id }, { sent }] = await Promise.all([params, searchParams])
  const user = await requireUser(`/bookings/${encodeURIComponent(id)}`)
  const booking = await getRoomBooking(id, user)
  if (!booking || booking.user_id !== user.id) notFound()
  const accounts = await getAccounts(booking.accommodation_id)
  const active = ['pending', 'confirmed'].includes(booking.status)
  const paid = amountReceived(booking)
  const desk = Boolean(booking.extras) // supabase/28_hotel_desk.sql has run
  const stage = payStage(booking)
  const hold = stage === 'unpaid' && holdLeft(booking.hold_until)
  const canCancel = desk && stage !== 'lapsed' && !booking.no_show_at && active && !booking.checked_in_at && booking.check_in >= today()

  return (
    <>
      <Link href="/bookings" className="btn btn-soft btn-small"><span aria-hidden="true">←</span> My bookings</Link>
      <header className="mb-6 mt-3 flex flex-wrap items-center gap-3">
        <h1 className="page-title">Booking {booking.number}</h1>
        <StatusBadge booking={booking} />
      </header>
      {hold && <HoldTimer key={booking.hold_until} {...hold} />}
      {stage === 'lapsed' && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 panel p-4">
          <p className="font-medium">The first half was not paid in time, so this room is not booked and is free for others again.</p>
          <Link href={`/hotels/${booking.accommodation_id}?room=${booking.room_id}#rooms`} className="btn btn-primary btn-small">Book again</Link>
        </div>
      )}
      {sent && active && !stage && (
        <p role="status" className="mb-6 rounded-xl bg-brand-50 p-4 font-medium text-brand-900">
          {booking.status === 'confirmed' ? 'Your room is booked. Please pay the first half below.' : 'Your request was sent. We keep the room for you, and you see the answer here.'}
        </p>
      )}
      {booking.no_show_at && <p className="mb-6 rounded-xl bg-amber-100 p-4 text-amber-900">The hotel marked this booking as “did not arrive”. Please contact us if that is wrong.</p>}
      {active && stage !== 'lapsed' && <div className="mb-6 card p-5"><BookingSteps booking={booking} /></div>}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        {active ? <PaymentPanel booking={booking} accounts={accounts} /> : (
          <section className="card p-5">
            <p>{booking.status === 'cancelled' ? 'You cancelled this booking.' : 'The hotel could not confirm this booking.'}</p>
            {paid > 0 && <p className="mt-2 font-medium">{refundText(booking, paid)}</p>}
          </section>
        )}
        <section className="card p-5">
          <h2 className="break-words text-xl font-bold">{booking.accommodation?.name ?? 'A hotel that is no longer listed'}</h2>
          <p>{booking.room}</p>
          <dl className="mt-3 space-y-1.5 border-t border-brand-100 pt-3">
            {[['Check-in', formatDay(booking.check_in)], ['Check-out', formatDay(booking.check_out)], ['Rooms', booking.rooms], ['Guests', booking.guests], ...(booking.room_numbers ? [['Room number', booking.room_numbers]] : []), ['Name', booking.guest_name], ['Phone', booking.contact_phone]].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4"><dt>{label}</dt><dd className="min-w-0 break-words text-right font-semibold">{value}</dd></div>
            ))}
          </dl>
          <div className="mt-3 border-t border-brand-100 pt-3"><NightList nights={booking.night_prices} rooms={booking.rooms} /></div>
          <p className="mt-3 flex justify-between gap-4 border-t border-brand-200 pt-3 text-lg font-bold"><span>Total</span><span>{taka(booking.total_bdt)}</span></p>
          {booking.admin_note && <p className="mt-3 break-words text-sm">Message: {booking.admin_note}</p>}
          {desk && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-brand-100 pt-4">
              {!stage && <Link href={`/bookings/${booking.id}/slip`} className="btn btn-secondary btn-small">Booking slip</Link>}
              {!canChange(booking, today()) && <Link href={`/bookings/${booking.id}/change`} className="btn btn-secondary btn-small">Change days or rooms</Link>}
            </div>
          )}
          {canCancel && <CancelBooking booking={booking} today={today()} />}
        </section>
      </div>
    </>
  )
}
