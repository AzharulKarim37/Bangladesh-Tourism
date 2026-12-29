import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import DataForm from '@/components/DataForm'
import NightList from '@/components/NightList'
import RoomArt from '@/components/RoomArt'
import { bookRoom } from '@/app/bookings/actions'
import { getAccounts } from '@/lib/bookings'
import { formatDay, taka } from '@/lib/format'
import { getAvailability, getPartner, stayPhotos } from '@/lib/partner-stays'
import { cancelRule, halfOf, paymentMethods } from '@/lib/payments'
import { readStay, roomOffer, stayQuery } from '@/lib/rooms'
import { formatTime } from '@/lib/trip-entries'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Book a room' }

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

const fields = [
  { name: 'guest_name', label: 'Name of the main guest', autoComplete: 'name', maxLength: 120 },
  { name: 'contact_phone', label: 'Phone number', type: 'tel', autoComplete: 'tel' },
  { name: 'guest_note', label: 'Requests for the hotel (optional)', type: 'textarea', rows: 3, maxLength: 500, placeholder: 'Late arrival, extra bed, quiet room…' },
]

export default async function BookRoomPage({ params, searchParams }) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const wanted = readStay(query)
  const roomId = /^\d{1,15}$/.test(query.room) ? query.room : ''
  const user = await requireUser(`/hotels/${encodeURIComponent(id)}/book?room=${roomId}&${stayQuery(wanted)}`)
  const hotel = await getPartner(id)
  const room = hotel?.rooms.find((option) => String(option.id) === roomId)
  if (!room) notFound()

  // Rooms with numbers are counted by the numbers that were chosen.
  const numbers = wanted.numbers.filter((number) => room.numbers?.includes(number))
  const stay = { ...wanted, numbers, rooms: numbers.length || wanted.rooms }
  const accounts = await getAccounts(hotel.id)
  const mustChoose = room.numbers?.length > 0 && !numbers.length
  const { nights, problem: full, total } = roomOffer(room, await getAvailability(hotel.id, stay.checkIn, stay.checkOut), stay)
  const problem = mustChoose ? 'Choose your room number first' : full
  const back = `/hotels/${hotel.id}?room=${room.id}&${stayQuery(stay)}#rooms`
  const photo = stayPhotos(hotel, room.id)[0]

  return (
    <>
      <Link href={back} className="btn btn-soft btn-small"><span aria-hidden="true">←</span> All rooms</Link>
      <h1 className="mb-6 mt-3 page-title">Book your room</h1>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
        <section className="overflow-hidden rounded-3xl border border-brand-100 bg-surface shadow-lift lg:order-last">
          <div className="relative aspect-[2/1] bg-brand-100">{photo ? <Image src={photo.url} alt={photo.caption} fill sizes="(min-width: 1024px) 24rem, 100vw" className="object-cover" /> : <RoomArt seed={room.id} />}</div>
          <div className="p-5">
          <h2 className="break-words text-xl font-bold">{hotel.name}</h2>
          <p className="text-brand-900/75">{room.name}, {hotel.destination.name}</p>
          <dl className="mt-4 space-y-2 border-t border-brand-100 pt-4">
            <div className="flex justify-between gap-4"><dt>Check-in</dt><dd className="text-right font-semibold">{formatDay(stay.checkIn)}<span className="block text-sm font-normal">from {formatTime(hotel.check_in_time)}</span></dd></div>
            <div className="flex justify-between gap-4"><dt>Check-out</dt><dd className="text-right font-semibold">{formatDay(stay.checkOut)}<span className="block text-sm font-normal">by {formatTime(hotel.check_out_time)}</span></dd></div>
            {numbers.length > 0 && <div className="flex justify-between gap-4"><dt>{numbers.length === 1 ? 'Room number' : 'Room numbers'}</dt><dd className="text-right font-semibold">{numbers.join(', ')}</dd></div>}
            <div className="flex justify-between gap-4"><dt>Nights</dt><dd className="font-semibold">{stay.nights}</dd></div>
            <div className="flex justify-between gap-4"><dt>Guests</dt><dd className="font-semibold">{plural(stay.guests, 'guest')}, {plural(stay.rooms, 'room')}</dd></div>
          </dl>
          <div className="mt-4 border-t border-brand-100 pt-4"><NightList nights={nights} rooms={stay.rooms} /></div>
          <p className="mt-4 flex items-baseline justify-between gap-4 border-t border-brand-200 pt-4 font-bold"><span>Total</span><span className="text-2xl">{taka(total)}</span></p>
          </div>
        </section>

        {accounts?.length === 0 ? (
          <section className="panel p-5">
            <p role="status" className="mb-4 text-lg font-medium">This hotel does not take online payments yet, so it cannot be booked here.{hotel.phone && ` Please call ${hotel.phone}.`}</p>
            <Link href="/hotels" className="btn btn-primary">See other hotels</Link>
          </section>
        ) : problem ? (
          <section className="panel p-5">
            <p role="status" className="mb-4 text-lg font-medium">{problem}</p>
            <Link href={back} className="btn btn-primary">Choose other days or rooms</Link>
          </section>
        ) : (
          <section>
            <DataForm
              action={bookRoom.bind(null, { roomId: room.id, checkIn: stay.checkIn, checkOut: stay.checkOut, guests: stay.guests, rooms: stay.rooms, numbers, total })}
              fields={fields} values={{ guest_name: user.name }} idPrefix="room" submitLabel="Continue to payment"
            />
            <ul className="mt-5 list-disc space-y-1 pl-5 text-sm text-brand-900/75">
              <li>We hold the room for 30 minutes. It is only booked when the hotel has received the first half.</li>
              <li>Next, you pay with {accounts?.map(({ method }) => paymentMethods[method]).join(' or ')}.</li>
              <li>You pay in two halves: {taka(halfOf(total, 'advance'))} before check-in, and {taka(halfOf(total, 'rest'))} at check-out.</li>
              <li>{cancelRule(hotel)}</li>
            </ul>
            {hotel.house_rules && <div className="mt-5 panel p-4 text-sm"><h2 className="mb-1 font-semibold">Rules of the hotel</h2><p className="whitespace-pre-line break-words">{hotel.house_rules}</p></div>}
          </section>
        )}
      </div>
    </>
  )
}
