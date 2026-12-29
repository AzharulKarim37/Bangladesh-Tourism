import HotelFront from '@/components/HotelFront'
import Icon from '@/components/Icon'
import PartnerCard from '@/components/PartnerCard'
import StaySearch from '@/components/StaySearch'
import { today } from '@/lib/booking-rules'
import { formatDay } from '@/lib/format'
import { getAvailability, getPartners } from '@/lib/partner-stays'
import { isNumberTaken, matchesRoom, readStay, roomOffer, stayQuery } from '@/lib/rooms'
import { readDay } from '@/lib/seasons'

export const metadata = { title: 'Partner hotels', description: 'Hotels and resorts you can book on this website, with free rooms and prices for each day.' }

export default async function HotelsPage({ searchParams }) {
  const params = await searchParams
  const partners = await getPartners()
  const header = (
    <section className="bleed relative isolate -mt-8 overflow-hidden bg-[#083a45]">
      <div className="wrap grid items-end gap-8 md:grid-cols-[1fr_20rem] lg:grid-cols-[1fr_26rem]">
        <div className="pb-24 pt-12 sm:pt-16">
          <h1 className="text-4xl font-bold text-white sm:text-6xl">Partner hotels</h1>
          <p className="mt-3 max-w-xl text-lg text-white">Hotels we work with. Pick the exact room you want, see its free days, and book it here.</p>
          <ol className="mt-7 flex flex-col gap-x-8 gap-y-3 text-white sm:flex-row sm:flex-wrap">
            {[['bed', 'Choose your room'], ['calendar', 'Choose your days'], ['money', 'Pay half to book']].map(([icon, text]) => (
              <li key={text} className="flex items-center gap-2.5 font-medium"><span className="flex size-10 shrink-0 items-center justify-center rounded-t-xl rounded-b-sm bg-sun-400 text-ink"><Icon name={icon} /></span>{text}</li>
            ))}
          </ol>
        </div>
        <HotelFront seed={1} className="mb-14 hidden h-80 w-full md:block" />
      </div>
    </section>
  )
  if (!partners?.length) return <>{header}<p className="mt-8 text-lg">We are still adding partner hotels. Until then, find hotels on the page of each destination.</p></>

  const stay = readStay(params)
  const places = [...new Map(partners.map(({ destination }) => [destination.slug, destination.name]))].sort((a, b) => a[1].localeCompare(b[1]))
  const place = places.some(([slug]) => slug === params.place) ? params.place : ''
  const search = typeof params.q === 'string' ? params.q.slice(0, 80) : ''
  const days = await getAvailability(null, stay.checkIn, stay.checkOut)
  // Hotels with a suitable room first, the cheapest at the top.
  const found = partners.filter(({ destination }) => !place || destination.slug === place).map((partner) => {
    const rooms = partner.rooms.filter((room) => matchesRoom(room, search, `${partner.name} ${partner.destination.name}`))
    const offers = rooms.map((room) => ({
      ...roomOffer(room, days, { ...stay, numbers: [] }), freeNumbers: (room.numbers ?? []).filter((number) => !isNumberTaken(days, room.id, number, stay.checkIn, stay.checkOut)),
    })).filter(({ problem }) => !problem)
    offers.sort((a, b) => a.total - b.total)
    return { partner, rooms, offers, offer: offers[0] ?? null }
  }).filter(({ rooms }) => rooms.length > 0).toSorted((a, b) => (a.offer?.total ?? Infinity) - (b.offer?.total ?? Infinity) || 0)
  // Without chosen days, the hotel page opens with an empty calendar.
  const link = [readDay(params.in) && stayQuery({ ...stay, numbers: [] }), search && `q=${encodeURIComponent(search)}`].filter(Boolean).join('&')
  const free = found.filter(({ offer }) => offer).length

  return (
    <>
      {header}
      <div className="relative -mt-14"><StaySearch key={`${place} ${stayQuery(stay)} ${search}`} action="/hotels" stay={stay} today={today()} places={places} place={place} search={search} /></div>
      <p role="status" className="mb-4 mt-8 text-lg font-medium">{found.length === 0 ? 'No partner hotel has a room like this. Try fewer words or another place.' : `${free === 1 ? '1 hotel has' : `${free} hotels have`} a suitable room for ${stay.nights === 1 ? '1 night' : `${stay.nights} nights`}, from ${formatDay(stay.checkIn)} to ${formatDay(stay.checkOut)}`}</p>
      <ul className="space-y-6">
        {found.map(({ partner, offer, offers }) => <PartnerCard key={partner.id} stay={partner} offer={offer} query={link} rooms={offers.slice(0, 3)} showNumbers={search !== ''} nights={stay.nights} />)}
      </ul>
    </>
  )
}
