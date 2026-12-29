import Link from 'next/link'
import { notFound } from 'next/navigation'
import NightList from '@/components/NightList'
import PrintButton from '@/components/PrintButton'
import { getRoomBooking } from '@/lib/bookings'
import { bookingStatuses } from '@/lib/booking-rules'
import { formatDate, formatDay, taka } from '@/lib/format'
import { amountReceived, billOf, cancelRule, partNames, paymentMethods } from '@/lib/payments'
import { formatTime } from '@/lib/trip-entries'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Booking slip' }

function Rows({ rows }) {
  return (
    <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-2 print:grid-cols-2">
      {rows.filter(([, value]) => value).map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 border-b border-brand-100 pb-1.5"><dt className="text-brand-900/75">{label}</dt><dd className="min-w-0 break-words text-right font-semibold">{value}</dd></div>
      ))}
    </dl>
  )
}

export default async function SlipPage({ params }) {
  const { id } = await params
  const user = await requireUser(`/bookings/${encodeURIComponent(id)}/slip`)
  const booking = await getRoomBooking(id, user)
  if (!booking) notFound()
  const hotel = booking.accommodation
  const received = (booking.payments ?? []).filter(({ status }) => status === 'received')
  const closed = ['cancelled', 'rejected'].includes(booking.status) || booking.no_show_at
  const left = billOf(booking) - amountReceived(booking)

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={booking.user_id === user.id && !booking.walk_in ? `/bookings/${booking.id}` : `/admin/partners/${booking.accommodation_id}`} className="btn btn-soft btn-small"><span aria-hidden="true">←</span> Back</Link>
        <PrintButton />
      </div>
      <article className="card p-6 sm:p-8 print:border-0 print:p-0 print:shadow-none">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b-4 border-sun-400 pb-4">
          <div className="min-w-0">
            <p className="text-sm">Bangladesh Tourism, booking slip</p>
            <h1 className="break-words text-3xl font-bold">{hotel?.name ?? 'Hotel'}</h1>
            <p className="break-words">{[hotel?.address, hotel?.destination?.name, hotel?.phone].filter(Boolean).join(', ')}</p>
          </div>
          <div className="text-right"><p className="text-2xl font-bold">{booking.number}</p><p>{booking.no_show_at ? 'Did not arrive' : bookingStatuses[booking.status]}</p></div>
        </header>
        <Rows rows={[
          ['Guest', booking.guest_name], ['Phone', booking.contact_phone],
          ['Check-in', `${formatDay(booking.check_in)}${hotel?.check_in_time ? `, ${formatTime(hotel.check_in_time)}` : ''}`],
          ['Check-out', `${formatDay(booking.check_out)}${hotel?.check_out_time ? `, ${formatTime(hotel.check_out_time)}` : ''}`],
          ['Room', booking.room], ['Room number', booking.room_numbers], ['Rooms', booking.rooms], ['Guests', booking.guests], ['Booked on', formatDate(booking.created_at)],
        ]} />
        <h2 className="mb-2 mt-7 text-xl font-bold">Bill</h2>
        <NightList nights={booking.night_prices} rooms={booking.rooms} />
        <ul className="mt-1 space-y-1 text-sm">
          {(booking.extras ?? []).map((extra) => <li key={extra.id} className="flex justify-between gap-4"><span className="min-w-0 break-words">{extra.name}</span><span>{taka(extra.amount_bdt)}</span></li>)}
        </ul>
        <p className="mt-3 flex justify-between gap-4 border-t border-brand-200 pt-3 text-lg font-bold"><span>Total</span><span>{taka(billOf(booking))}</span></p>
        {received.map((payment) => (
          <p key={payment.id} className="mt-1 flex justify-between gap-4 text-sm"><span>{partNames[payment.part]}: {paymentMethods[payment.method]}{payment.reference && ` ${payment.reference}`}</span><span>− {taka(payment.amount_bdt)}</span></p>
        ))}
        {booking.refunded_at && <p className="mt-1 flex justify-between gap-4 text-sm"><span>Returned to the guest</span><span>{taka(booking.refund_bdt)}</span></p>}
        {!closed && <p className="mt-2 flex justify-between gap-4 text-lg font-bold"><span>Still to pay</span><span>{taka(left)}</span></p>}
        {!closed && <p className="mt-6 text-sm">{cancelRule(booking)}</p>}
        {hotel?.house_rules && <p className="mt-2 whitespace-pre-line break-words text-sm">{hotel.house_rules}</p>}
      </article>
    </div>
  )
}
