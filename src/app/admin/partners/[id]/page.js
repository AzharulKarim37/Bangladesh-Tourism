import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { deleteStayPhoto, savePartner, saveRoomDays, setPartner, uploadStayPhoto } from '../actions'
import { saveRecord } from '@/app/admin/actions'
import { bookAtDesk } from '@/app/admin/bookings/actions'
import ActionButton from '@/components/ActionButton'
import { accountFields, deskFields, partnerFields, roomDayFields, roomFields } from '@/components/admin/fields'
import HotelToday from '@/components/admin/HotelToday'
import PhotoForm from '@/components/admin/PhotoForm'
import RecordList from '@/components/admin/RecordList'
import RoomBoard from '@/components/admin/RoomBoard'
import AdminsOnly from '@/components/AdminsOnly'
import DataForm from '@/components/DataForm'
import RoomCalendar from '@/components/RoomCalendar'
import { today } from '@/lib/booking-rules'
import { getAccounts } from '@/lib/bookings'
import { taka } from '@/lib/format'
import { getAvailability, getHotelBookings, getPartnerForAdmin } from '@/lib/partner-stays'
import { paymentMethods, payStage } from '@/lib/payments'
import { CALENDAR_DAYS } from '@/lib/rooms'
import { addDays, readDay } from '@/lib/seasons'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Rooms and prices' }

export default async function AdminPartnerPage({ params, searchParams }) {
  const { id } = await params
  const user = await requireUser(`/admin/partners/${encodeURIComponent(id)}`)
  if (user.role !== 'admin') return <AdminsOnly />
  const [stay, query] = await Promise.all([getPartnerForAdmin(id), searchParams])
  if (!stay) notFound()

  const from = readDay(query.from) ?? today()
  const until = addDays(from, CALENDAR_DAYS)
  const [days, bookings, accounts] = await Promise.all([stay.rooms.length ? getAvailability(stay.id, from, until) : [], getHotelBookings(stay.id, today()).then((all) => all.filter((booking) => payStage(booking) !== 'lapsed')), getAccounts(stay.id)])
  const rooms = stay.rooms.map((room) => [room.id, room.name])

  return (
    <div className="max-w-5xl">
      <Link href="/admin/partners" className="btn btn-soft btn-small"><span aria-hidden="true">←</span> Partner hotels</Link>
      <h1 className="mt-3 page-title">{stay.name}</h1>
      <div className="mb-6 mt-2 flex flex-wrap items-center gap-3">
        <span className="text-brand-900/75">{stay.destination.name}</span>
        {stay.is_active && stay.rooms.some((room) => room.is_active) && stay.destination.is_published
          ? <Link href={`/hotels/${stay.id}`} className="btn btn-soft btn-small">View on the website</Link>
          : <span className="text-sm">Visitors cannot see it yet. Add a room, and show both on the website.</span>}
      </div>

      {accounts?.length === 0 && (
        <section className="mb-8 rounded-2xl border-2 border-sun-400 bg-surface p-5">
          <h2 className="text-xl font-bold">Add a payment account to open booking</h2>
          <p className="mb-4 mt-1">Visitors cannot book this hotel yet, because they have no way to pay. Enter the hotel’s own number, and check it twice: guests send real money there.</p>
          <DataForm action={saveRecord.bind(null, 'stay_accounts', null, stay.id)} fields={accountFields} idPrefix="first-account" submitLabel="Save and open booking" />
        </section>
      )}

      {stay.rooms.length > 0 && <HotelToday bookings={bookings} total={stay.rooms.filter((room) => room.is_active).reduce((sum, room) => sum + room.total_rooms, 0)} today={today()} />}
      <RoomBoard rooms={stay.rooms} bookings={bookings} today={today()} />

      {accounts && rooms.length > 0 && (
        <details className="mt-6 card">
          <summary className="cursor-pointer p-5 text-lg font-bold">Book for a guest at the desk or on the phone</summary>
          <div className="px-5 pb-5"><DataForm action={bookAtDesk} fields={deskFields(rooms)} values={{ check_in: today(), check_out: addDays(today(), 1), rooms: 1, guests: 2, method: 'cash', room_id: rooms.length === 1 ? rooms[0][0] : '' }} idPrefix="desk" submitLabel="Book the room" /></div>
        </details>
      )}

      <RecordList
        intro={<p className="mb-3">Add each type of room once, with the numbers of its rooms. Visitors see them and choose their own room.</p>}
        table="stay_rooms" title="Room types" addLabel="Add room type" parentId={stay.id} rows={stay.rooms.map((room) => ({ ...room, numbers: room.numbers?.join(', ') }))} fields={roomFields} newValues={{ is_active: true, max_guests: 2 }}
        label={(row) => `${row.name}: ${taka(row.price_bdt)}, ${row.total_rooms} ${row.total_rooms === 1 ? 'room' : 'rooms'}${row.numbers ? ` (${row.numbers})` : ''}${row.is_active ? '' : ', hidden'}`}
      />

      {stay.rooms.length > 0 && (
        <section id="calendar" className="mt-10 scroll-mt-20">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">Free rooms and prices by day</h2>
            <div className="flex gap-2">
              <Link href={`/admin/partners/${stay.id}?from=${addDays(from, -CALENDAR_DAYS)}#calendar`} scroll={false} className="btn btn-secondary btn-small">Earlier</Link>
              <Link href={`/admin/partners/${stay.id}?from=${until}#calendar`} scroll={false} className="btn btn-secondary btn-small">Later</Link>
            </div>
          </div>
          <RoomCalendar rooms={stay.rooms} days={days} dates={Array.from({ length: CALENDAR_DAYS }, (_, index) => addDays(from, index))} />
          <p className="mb-5 mt-2 text-sm text-brand-900/75">Rooms with a booking, or a request that waits for your answer, are already taken off.</p>
          <div className="card p-5">
            <h3 className="mb-1 text-lg font-bold">Change some days</h3>
            <p className="mb-4 text-sm text-brand-900/75">For Eid, a holiday or repairs. Leave both numbers empty to make the days ordinary again.</p>
            <DataForm action={saveRoomDays.bind(null, stay.id)} fields={roomDayFields(rooms)} values={{ from, to: from, room_id: rooms.length === 1 ? rooms[0][0] : '' }} idPrefix="days" submitLabel="Save days" />
          </div>
        </section>
      )}

      {accounts && (
        <RecordList
          intro={<p className="mb-3">Guests send the first half of the price here. The room is only booked when you mark the payment as received. Check every number twice.</p>}
          table="stay_accounts" title="Where guests pay" addLabel="Add account" parentId={stay.id} rows={accounts} fields={accountFields}
          label={(row) => `${paymentMethods[row.method]}: ${row.account}`}
        />
      )}

      <section id="photos" className="mt-10">
        <h2 className="mb-3 text-2xl font-bold">Photos</h2>
        {stay.photos.length > 0 && (
          <ul className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {stay.photos.map((photo) => (
              <li key={photo.id} className="card p-3">
                <div className="relative mb-2 aspect-[3/2] overflow-hidden rounded-xl bg-brand-50"><Image src={photo.url} alt={photo.alt_text} fill sizes="280px" className="object-cover" /></div>
                <p className="break-words text-sm">{photo.alt_text}</p>
                <p className="mb-2 text-sm text-brand-900/75">{stay.rooms.find((room) => room.id === photo.room_id)?.name ?? 'The whole hotel'}</p>
                <ActionButton danger action={deleteStayPhoto.bind(null, photo.id)} confirm="Delete this photo?">Delete</ActionButton>
              </li>
            ))}
          </ul>
        )}
        <PhotoForm upload={uploadStayPhoto.bind(null, stay.id)} parts={rooms} partName="part_id" partLabel="Room" wholeLabel="The whole hotel" />
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-2xl font-bold">Hotel details</h2>
        <DataForm
          action={savePartner.bind(null, stay.id)} fields={partnerFields} idPrefix="partner" center={stay.destination}
          values={{ ...stay, check_in_time: stay.check_in_time.slice(0, 5), check_out_time: stay.check_out_time.slice(0, 5) }}
        />
      </section>

      <section className="mt-10 rounded-2xl border border-red-300 p-5">
        <h2 className="mb-1 font-semibold">End the partnership</h2>
        <p className="mb-3 text-sm">Visitors can no longer book it here. Its rooms and existing bookings are kept.</p>
        <ActionButton danger action={setPartner.bind(null, stay.id, false)} confirm={`Stop bookings for ${stay.name}?`}>End partnership</ActionButton>
      </section>
    </div>
  )
}
