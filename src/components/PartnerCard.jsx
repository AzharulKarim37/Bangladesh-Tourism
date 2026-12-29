import Image from 'next/image'
import Link from 'next/link'
import Facilities from './Facilities'
import HotelFront from './HotelFront'
import Icon from './Icon'
import { taka } from '@/lib/format'
import { stayPhotos } from '@/lib/partner-stays'
import { acLabel, readFacilities } from '@/lib/rooms'
import { stayKind } from '@/lib/stays'

export const PartnerBadge = () => <span className="inline-flex items-center gap-1.5 rounded-full bg-sun-400 px-3 py-1 text-sm font-semibold text-ink"><Icon name="check" className="size-4" />Partner hotel</span>

const SHOWN = 8 // room numbers for each type

// A hotel that can be booked here, in the shape of a ticket: the photo, the hotel, and the price to tear off.
// query: the dates to open it with. rooms: offers of the kinds of rooms that are free, with the numbers that are free.
// showNumbers: when the visitor searched for a kind of room.
// offer: { total, free } of its cheapest free room for those dates, or null when it is full.
export default function PartnerCard({ stay, query, offer, nights, rooms = [], showNumbers = false }) {
  const photos = stayPhotos(stay)
  const facilities = readFacilities(stay.facilities).slice(0, 4)
  const notch = 'absolute z-10 size-7 rounded-full border border-brand-100 bg-surface'
  return (
    <li className="group card-link relative grid overflow-hidden rounded-3xl border border-brand-100 bg-surface shadow-card md:grid-cols-[17rem_1fr] lg:grid-cols-[19rem_1fr_15rem]">
      <div className="relative aspect-[3/2] overflow-hidden bg-[#083a45] md:aspect-auto md:min-h-72">
        {photos[0]
          ? <Image src={photos[0].url} alt={photos[0].caption} fill sizes="(min-width: 768px) 19rem, 100vw" className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
          : <HotelFront seed={stay.id} className="absolute inset-x-0 bottom-0 mx-auto h-[88%] w-full" />}
        <span className="absolute left-4 top-4"><PartnerBadge /></span>
      </div>
      <div className="min-w-0 p-5 sm:p-6">
        {stay.stars && <p className="text-bloom-600"><span aria-hidden="true">{'★'.repeat(stay.stars)}</span><span className="sr-only">{stay.stars} stars</span></p>}
        <h2 className="break-words text-2xl font-bold">
          <Link href={`/hotels/${stay.id}?${query}`} className="after:absolute after:inset-0">{stay.name}</Link>
        </h2>
        <p className="mt-1 flex items-center gap-1.5 text-brand-900/75"><Icon name="pin" className="size-4" />{stayKind(stay)} in {stay.destination.name}</p>
        {stay.description && <p className="mt-3 line-clamp-2 break-words">{stay.description}</p>}
        {facilities.length > 0 && <div className="mt-4"><Facilities names={facilities} /></div>}
        {rooms.length > 0 && (
          <ul aria-label="Free kinds of rooms" className="relative z-10 mt-5 divide-y divide-brand-100 border-y border-brand-100">
            {rooms.map(({ room, total, free, freeNumbers }) => (
              <li key={room.id}>
                <Link href={`/hotels/${stay.id}?room=${room.id}&${query}#rooms`} className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 px-2 py-2 hover:bg-brand-50">
                  <span className="flex min-w-0 items-center gap-2 break-words font-medium"><Icon name="bed" className="size-5 shrink-0 text-brand-700" />{room.name}{acLabel(room) && `, ${acLabel(room)}`}</span>
                  <span><strong>{taka(total)}</strong> <span className="text-sm">{free} free</span></span>
                </Link>
                {showNumbers && freeNumbers.length > 0 && (
                  <ul aria-label={`Free rooms: ${room.name}`} className="flex flex-wrap gap-2 px-2 pb-3">
                    {freeNumbers.slice(0, SHOWN).map((number) => (
                      <li key={number}><Link href={`/hotels/${stay.id}?room=${room.id}&no=${encodeURIComponent(number)}&${query}#rooms`} className="inline-flex min-h-10 items-center rounded-t-xl rounded-b-sm border-b-4 border-green-700 bg-green-100 px-3 text-sm font-semibold text-green-900 hover:underline dark:bg-green-900 dark:text-green-100">Room {number}</Link></li>
                    ))}
                    {freeNumbers.length > SHOWN && <li className="flex min-h-9 items-center text-sm">+{freeNumbers.length - SHOWN} more</li>}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {/* The part of the ticket to tear off. */}
      <div className="relative flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-brand-200 bg-brand-50 p-5 sm:p-6 md:col-span-2 lg:col-span-1 lg:flex-col lg:flex-nowrap lg:items-stretch lg:justify-center lg:border-l-2 lg:border-t-0">
        <span aria-hidden="true" className={`${notch} -left-3.5 -top-3.5`} />
        <span aria-hidden="true" className={`${notch} -right-3.5 -top-3.5 lg:-bottom-3.5 lg:-left-3.5 lg:right-auto lg:top-auto`} />
        {offer ? (
          <div>
            <p className="text-sm text-brand-900/75">Lowest price for {nights} {nights === 1 ? 'night' : 'nights'}</p>
            <p><strong className="text-3xl">{taka(offer.total)}</strong></p>
            <p className={`mt-1 text-sm font-medium ${offer.free <= 3 ? 'text-bloom-700 dark:text-bloom-600' : 'text-green-800 dark:text-green-300'}`}>{offer.free <= 3 ? `Only ${offer.free} left` : `${offer.free} rooms free`}: {offer.room.name}</p>
          </div>
        ) : <p className="font-medium text-red-800">No suitable room on these days</p>}
        <span aria-hidden="true" className="btn btn-primary">See rooms</span>
      </div>
    </li>
  )
}
