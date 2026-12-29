import Link from 'next/link'
import { bookingStatuses } from '@/lib/booking-rules'
import { taka } from '@/lib/format'
import { payStage } from '@/lib/payments'

const statusClass = {
  pending: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-brand-100 text-brand-900',
  rejected: 'bg-red-100 text-red-900',
  cancelled: 'bg-gray-200 text-gray-800',
}

const stageNames = { unpaid: 'Not paid yet', checking: 'Checking the payment', lapsed: 'Not paid in time' }

export function StatusBadge({ booking }) {
  const stage = payStage(booking)
  const text = stage ? stageNames[stage] : booking.no_show_at ? 'Did not arrive' : booking.checked_out_at ? 'Checked out' : booking.checked_in_at ? 'Checked in' : bookingStatuses[booking.status]
  return <span className={`rounded px-2 py-0.5 text-sm ${stage === 'lapsed' ? statusClass.cancelled : statusClass[booking.status]}`}>{text}</span>
}

export default function BookingSummary({ booking }) {
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <h2 className="min-w-0 break-words font-semibold">{booking.title}</h2>
        <StatusBadge booking={booking} />
      </div>
      {booking.destination && (
        <p><Link href={`/destinations/${booking.destination.slug}`} className="btn btn-soft btn-small">{booking.destination.name}</Link></p>
      )}
      {booking.room && <p className="font-medium">{booking.room}</p>}
      <p>{booking.details}</p>
      {booking.guest_name && <p className="text-sm">Guest: {booking.guest_name}</p>}
      {booking.guest_note && <p className="break-words text-sm">Request: {booking.guest_note}</p>}
      {booking.number && <p className="text-sm text-brand-900/75">Booking number {booking.number}</p>}
      <p className="font-medium">{taka(booking.total_bdt)}</p>
    </>
  )
}
