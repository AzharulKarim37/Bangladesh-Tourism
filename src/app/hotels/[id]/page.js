import Link from 'next/link'
import { notFound } from 'next/navigation'
import { addMonths } from '@/components/DayPicker'
import Facilities from '@/components/Facilities'
import HotelFront from '@/components/HotelFront'
import Icon from '@/components/Icon'
import { PartnerBadge } from '@/components/PartnerCard'
import MyStays from '@/components/MyStays'
import PhotoHero from '@/components/PhotoHero'
import RoomBooking from '@/components/RoomBooking'
import SectionNav from '@/components/SectionNav'
import StepMark from '@/components/StepMark'
import { today } from '@/lib/booking-rules'
import { getStaysAt } from '@/lib/bookings'
import { taka } from '@/lib/format'
import { getAvailability, getPartner, stayPhotos } from '@/lib/partner-stays'
import { cancelRule, paymentMethods } from '@/lib/payments'
import { readFacilities, readStay } from '@/lib/rooms'
import { readDay } from '@/lib/seasons'
import { hasPosition, stayKind } from '@/lib/stays'
import { formatTime } from '@/lib/trip-entries'
import { getCurrentUser } from '@/lib/user'

export async function generateMetadata({ params }) {
  const stay = await getPartner((await params).id)
  return { title: stay ? `${stay.name}, ${stay.destination.name}` : 'Hotel not found' }
}

// The top of the page while the hotel has no photos.
function DrawnHero({ hotel, location, top, children }) {
  return (
    <section className="bleed relative isolate -mt-8 overflow-hidden bg-[#083a45]">
      <div className="wrap grid min-h-[24rem] items-end gap-8 md:grid-cols-[1fr_28rem]">
        <div className="flex h-full min-w-0 flex-col justify-between gap-8 pb-8 pt-8">
        <div>{top}</div>
        <div>
          <h1 className="break-words text-4xl font-bold text-white drop-shadow-lg sm:text-6xl">{hotel.name}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-lg font-medium text-white drop-shadow"><Icon name="pin" />{location}</p>
          <div className="mt-5 flex flex-wrap gap-3">{children}</div>
        </div>
        </div>
        <HotelFront seed={hotel.id} className="h-52 w-full md:h-[22rem]" />
      </div>
    </section>
  )
}

export default async function HotelPage({ params, searchParams }) {
  const [hotel, query] = await Promise.all([params.then(({ id }) => getPartner(id)), searchParams])
  if (!hotel) notFound()

  // Without dates in the address, the visitor picks them on the calendar.
  const wanted = readStay(query)
  const stay = readDay(query.in) ? wanted : { ...wanted, checkIn: null, checkOut: null }
  const first = today()
  const month = (stay.checkIn ?? first).slice(0, 7)
  const start = `${month}-01`
  const [days, booked] = await Promise.all([
    getAvailability(hotel.id, start < first ? first : start, `${addMonths(month, 2)}-01`),
    getCurrentUser().then((user) => (user ? getStaysAt(hotel.id, user.id, first) : [])),
  ])

  const photos = stayPhotos(hotel)
  const facilities = readFacilities(hotel.facilities)
  const rooms = hotel.rooms.map((room) => ({ ...room, facilities: readFacilities(room.facilities), photos: stayPhotos(hotel, room.id) }))
  const location = [hotel.address, hotel.destination.name].filter(Boolean).join(', ')
  const top = (
    <div className="flex flex-wrap items-center gap-3">
      <Link href={`/destinations/${hotel.destination.slug}#stays`} className="btn btn-secondary btn-small"><span aria-hidden="true">←</span> {hotel.destination.name}</Link>
      <PartnerBadge />
    </div>
  )
  const buttons = (
    <>
      <a href="#rooms" className="btn btn-primary"><Icon name="bed" />Choose a room</a>
      {booked.length > 0 && <a href="#my-booking" className="btn btn-secondary"><Icon name="calendar" />{booked.length === 1 ? 'My booking' : 'My bookings'}</a>}
      {hasPosition(hotel) && (
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${hotel.latitude},${hotel.longitude}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary"><Icon name="route" />Directions</a>
      )}
    </>
  )
  const facts = [
    ['bed', stayKind(hotel), hotel.stars ? '★'.repeat(hotel.stars) : 'Type'],
    ['money', `From ${taka(rooms[0].price_bdt)}`, 'per night'],
    ['clock', formatTime(hotel.check_in_time), 'Check-in from'],
    ['clock', formatTime(hotel.check_out_time), 'Check-out by'],
  ]

  const about = hotel.description || facilities.length > 0
  const sections = [
    ...(booked.length ? [['my-booking', booked.length === 1 ? 'My booking' : 'My bookings']] : []),
    ['rooms', 'Rooms and prices'], ...(about ? [['about', 'About the hotel']] : []), ['rules', 'Payment and rules'],
  ]
  const rules = [
    ['money', 'Payment', hotel.pay_methods?.length ? `Half to book, with ${hotel.pay_methods.map((method) => paymentMethods[method]).join(' or ')}. The other half at check-out.` : 'Half to book, and the other half at check-out.'],
    ['calendar', 'Cancellation', cancelRule(hotel)],
    ...(hotel.house_rules ? [['book', 'House rules', hotel.house_rules]] : []),
  ]

  return (
    <>
      {photos.length > 0
        ? <PhotoHero photos={photos} name={hotel.name} location={location} top={top}>{buttons}</PhotoHero>
        : <DrawnHero hotel={hotel} location={location} top={top}>{buttons}</DrawnHero>}

      <ul className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-brand-100 bg-brand-100 lg:grid-cols-4">
        {facts.map(([icon, value, label]) => (
          <li key={label} className="flex items-center gap-3 bg-surface p-4">
            <span className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 sm:flex"><Icon name={icon} /></span>
            <span className="min-w-0"><strong className="block break-words">{value}</strong><span className="text-sm text-brand-900/75">{label}</span></span>
          </li>
        ))}
      </ul>

      <SectionNav sections={sections} />

      <MyStays bookings={booked} />

      <section id="rooms" className="mt-10 scroll-mt-8">
        <h2 className="flex items-center gap-3 text-3xl font-bold"><StepMark>1</StepMark>Choose your room</h2>
        <p className="mb-5 mt-1 text-brand-900/75">Select a room to see its free days and book it.</p>
        <RoomBooking hotelId={hotel.id} payMethods={hotel.pay_methods} rooms={rooms} days={days} loaded={[month, addMonths(month, 1)]} stay={stay} today={first} search={typeof query.q === 'string' ? query.q.slice(0, 80) : ''} roomId={rooms.find((room) => String(room.id) === query.room)?.id ?? null} />
      </section>

      {about && (
        <section id="about" className="mt-14 grid scroll-mt-8 items-start gap-8 border-t border-brand-100 pt-10 lg:grid-cols-[1fr_25rem]">
          <div className="min-w-0">
            <h2 className="mb-3 text-3xl font-bold">About the hotel</h2>
            {hotel.description
              ? <p className="max-w-prose whitespace-pre-line break-words text-lg leading-relaxed">{hotel.description}</p>
              : <p className="text-lg">{stayKind(hotel)} in {hotel.destination.name}.</p>}
          </div>
          {facilities.length > 0 && <div className="min-w-0"><h3 className="mb-3 text-lg font-bold">Facilities</h3><Facilities names={facilities} large /></div>}
        </section>
      )}

      <section id="rules" className="mt-14 scroll-mt-8 border-t border-brand-100 pt-10">
        <h2 className="mb-5 text-3xl font-bold">Payment and rules</h2>
        <ul className={`grid gap-4 ${rules.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          {rules.map(([icon, title, text]) => (
            <li key={title} className="panel min-w-0 p-5">
              <h3 className="mb-2 flex items-center gap-2.5 text-lg font-bold"><Icon name={icon} className="size-6 text-brand-700" />{title}</h3>
              <p className="whitespace-pre-line break-words">{text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
