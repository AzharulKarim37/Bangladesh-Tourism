import Link from 'next/link'
import BookingDesk from './BookingDesk'
import { formatDay, taka } from '@/lib/format'
import { payStage } from '@/lib/payments'
import { bookingNumber } from '@/lib/rooms'

// What happens in a partner hotel today, and the bookings that are coming.
// bookings: from getHotelBookings(). total: rooms that can be sold each night.
export default function HotelToday({ bookings, total, today }) {
  const month = today.slice(0, 7)
  const current = bookings.filter(({ check_out: out, checked_in_at: arrived, checked_out_at: left, no_show_at: missed }) => !left && !missed && (out >= today || arrived))
  const confirmed = current.filter(({ status }) => status === 'confirmed')
  const sum = (rows, key) => rows.reduce((all, row) => all + row[key], 0)
  const tonight = sum(confirmed.filter((row) => row.check_in <= today && (row.check_out > today || row.checked_in_at)), 'rooms')
  const waiting = current.filter((row) => row.status === 'pending' && payStage(row) !== 'unpaid')
  const facts = [
    ['Arriving today', confirmed.filter((row) => row.check_in === today && !row.checked_in_at).length],
    ['Leaving today', confirmed.filter((row) => row.check_out === today).length],
    ['Bookings checked in', confirmed.filter((row) => row.checked_in_at).length],
    ['Payments to check', current.filter((row) => row.payments?.some(({ status }) => status === 'sent')).length],
    ['Rooms in use tonight', `${tonight} of ${total}`],
    [`Confirmed for ${new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(`${month}-01`))}`, taka(sum(bookings.filter((row) => row.status === 'confirmed' && !row.no_show_at && row.check_in.startsWith(month)), 'total_bdt'))],
  ]
  const tag = (row) => (payStage(row) === 'unpaid' ? ['Not paid yet', 'bg-brand-50 text-brand-800'] : payStage(row) === 'checking' ? ['Check the payment', 'bg-sun-400 text-ink'] : row.status === 'pending' ? ['Waiting for you', 'bg-amber-100 text-amber-900']
    : row.checked_in_at && row.check_out > today ? ['Checked in', 'bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100']
    : row.check_in === today ? ['Arrives today', 'bg-sun-400 text-ink']
      : row.check_out === today ? ['Leaves today', 'bg-brand-100 text-brand-900']
        : row.check_in < today ? row.check_out < today ? ['Should have left', 'bg-red-100 text-red-900'] : ['Not checked in yet', 'bg-amber-100 text-amber-900'] : ['Confirmed', 'bg-brand-50 text-brand-800'])

  return (
    <section id="today">
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {facts.map(([label, value]) => <li key={label} className="card p-4"><strong className="block text-2xl">{value}</strong><span className="text-sm text-brand-900/75">{label}</span></li>)}
      </ul>
      <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Current and coming bookings</h2>
        <Link href="/admin/bookings" className={`btn btn-small ${waiting.length ? 'btn-primary' : 'btn-secondary'}`}>{waiting.length ? `Answer ${waiting.length} waiting` : 'All bookings'}</Link>
      </div>
      {current.length === 0 ? <p className="panel p-4">No bookings yet.</p> : (
        <ul className="divide-y divide-brand-100 card">
          {current.map((row) => {
            const [text, look] = tag(row)
            return (
              <li key={row.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{row.guest_name ?? 'Guest'} <span className={`ml-1 inline-block rounded-full px-2.5 py-0.5 text-sm ${look}`}>{text}</span></p>
                  <p className="text-sm">{formatDay(row.check_in)} to {formatDay(row.check_out)}</p>
                  <p className="break-words text-sm text-brand-900/75">{row.rooms} × {row.room_name ?? 'room'}, {row.guests} {row.guests === 1 ? 'guest' : 'guests'}, phone {row.contact_phone}</p>
                  {row.guest_note && <p className="break-words text-sm">Request: {row.guest_note}</p>}
                </div>
                <p className="sm:text-right"><strong>{taka(row.total_bdt)}</strong><span className="block text-sm text-brand-900/75">{bookingNumber(row.id)}</span></p>
                </div>
                <BookingDesk booking={row} today={today} />
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
