import Link from 'next/link'
import { notFound } from 'next/navigation'
import ChangeStay from '@/components/ChangeStay'
import { addMonths } from '@/components/DayPicker'
import { today } from '@/lib/booking-rules'
import { getRoomBooking } from '@/lib/bookings'
import { getAvailability, getRoom } from '@/lib/partner-stays'
import { amountReceived, canChange } from '@/lib/payments'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Change your booking' }

export default async function ChangeBookingPage({ params }) {
  const { id } = await params
  const user = await requireUser(`/bookings/${encodeURIComponent(id)}/change`)
  const booking = await getRoomBooking(id, user)
  if (!booking) notFound()
  const isGuest = booking.user_id === user.id && !booking.walk_in
  const back = <Link href={isGuest ? `/bookings/${booking.id}` : `/admin/partners/${booking.accommodation_id}`} className="btn btn-soft btn-small"><span aria-hidden="true">←</span> Back</Link>
  const heading = <h1 className="mb-6 mt-3 page-title">Change booking {booking.number}</h1>
  const first = today()
  const problem = canChange(booking, first, user.role === 'admin')
  const room = !problem && await getRoom(booking.room_id)
  if (problem || !room) return <>{back}{heading}<p className="panel p-4">{problem || 'This room is no longer offered.'}</p></>

  const month = first > booking.check_in ? first.slice(0, 7) : booking.check_in.slice(0, 7)
  const start = `${month}-01`
  const days = await getAvailability(booking.accommodation_id, start < first ? first : start, `${addMonths(month, 2)}-01`)
  return (
    <>
      {back}
      {heading}
      <p className="mb-5 text-lg">{booking.accommodation?.name}, {booking.room}</p>
      <ChangeStay booking={booking} room={room} days={days} loaded={[month, addMonths(month, 1)]} today={first} paid={amountReceived(booking)} />
    </>
  )
}
