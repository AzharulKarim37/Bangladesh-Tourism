'use client'

import { useCallback, useState, useTransition } from 'react'
import RoomNumbers from './RoomNumbers'
import StayDays from './StayDays'
import Stepper from './Stepper'
import { changeRoom } from '@/app/bookings/actions'
import { MAX_ROOMS } from '@/lib/booking-rules'
import { taka } from '@/lib/format'
import { holdNumbers, isNumberTaken, numbersOf, roomOffer, withOwnNights } from '@/lib/rooms'
import useStay from '@/lib/use-stay'

// Other days, rooms or guests for a booking. room: { id, max_guests, numbers }. paid: what the hotel already received.
export default function ChangeStay({ booking, room, days, loaded, today, paid }) {
  const [guests, setGuests] = useState(booking.guests)
  const [rooms, setRooms] = useState(booking.rooms)
  const [picks, setPicks] = useState(() => numbersOf(booking.room_numbers).filter((number) => room.numbers?.includes(number)))
  const [error, setError] = useState(null)
  const [pending, startTransition] = useTransition()
  const fixedCheckIn = Boolean(booking.checked_in_at) || booking.check_in < today
  const numbered = room.numbers?.length > 0
  const count = (numbered && picks.length) || rooms
  const adjust = useCallback((all) => holdNumbers(withOwnNights(all, booking), room.id, picks), [booking, room.id, picks])
  const stay = useStay({
    hotelId: booking.accommodation_id, days, loaded, roomId: room.id, count, today, fixedCheckIn, adjust,
    initial: { checkIn: booking.check_in, checkOut: booking.check_out },
  })
  const { checkIn, checkOut, nights } = stay

  // Nights before today cannot be full any more.
  const offer = nights ? roomOffer(room, stay.known.map((entry) => (entry.day < today ? { ...entry, free: Infinity } : entry)), { checkIn, checkOut, guests, rooms: count, numbers: picks }) : null
  const complete = offer?.nights.length === nights ? offer : null
  const changed = checkIn !== booking.check_in || checkOut !== booking.check_out || guests !== booking.guests || count !== booking.rooms || (numbered && picks.join(', ') !== (booking.room_numbers ?? ''))
  const problem = numbered && !picks.length ? 'Tap a room number to choose your room.' : complete && (complete.problem ?? (complete.total < paid ? `This costs less than the ${taka(paid)} already paid. Please ask us for help with this change.` : null))

  function save() {
    startTransition(async () => {
      const result = await changeRoom(booking.id, { checkIn, checkOut, guests, rooms: count, numbers: picks, total: complete.total })
      setError(result?.error ?? null)
    })
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[25rem_1fr]">
      <section aria-label="Choose your days" className="card p-4 sm:p-5"><StayDays stay={stay} fixedCheckIn={fixedCheckIn} /></section>
      <section className="card p-5">
        <div className="space-y-2">
          <Stepper label="Guests" value={guests} max={50} onChange={(value) => { setGuests(value); setRooms(Math.min(MAX_ROOMS, Math.max(rooms, Math.ceil(value / room.max_guests)))) }} />
          {!numbered && <Stepper label="Rooms" value={rooms} max={MAX_ROOMS} onChange={setRooms} />}
        </div>
        {numbered && (
          <div className="mt-4">
            <h2 className="mb-2 font-semibold">Room number</h2>
            <RoomNumbers
              name={booking.room} numbers={room.numbers} picked={picks} hasDates={nights > 0} onToggle={(number) => setPicks(picks.includes(number) ? picks.filter((other) => other !== number) : [...picks, number].slice(-MAX_ROOMS))}
              isTaken={(number) => nights > 0 && isNumberTaken(stay.known, room.id, number, checkIn, checkOut)}
            />
          </div>
        )}
        <dl className="mt-4 space-y-1.5 border-t border-brand-100 pt-4">
          <div className="flex justify-between gap-4"><dt>Price now</dt><dd>{taka(booking.total_bdt)}</dd></div>
          <div className="flex justify-between gap-4 text-xl font-bold"><dt>New price</dt><dd>{complete ? taka(complete.total) : '–'}</dd></div>
        </dl>
        <p className="mt-1 text-sm text-brand-900/75">Nights you already booked keep their price.</p>
        {(problem || error) && <p role="alert" className="mt-3 font-medium text-red-800">{problem || error}</p>}
        <button type="button" onClick={save} disabled={!changed || !complete || Boolean(problem) || pending} className="btn btn-primary mt-4 min-h-12 w-full">Save the change</button>
      </section>
    </div>
  )
}
