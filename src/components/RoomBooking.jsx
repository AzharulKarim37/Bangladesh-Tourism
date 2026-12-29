'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'
import Facilities from './Facilities'
import Icon from './Icon'
import PhotoDialog from './PhotoDialog'
import RoomArt from './RoomArt'
import RoomNumbers from './RoomNumbers'
import RoomSearch from './RoomSearch'
import StayDays from './StayDays'
import StepMark from './StepMark'
import Stepper from './Stepper'
import { MAX_ROOMS } from '@/lib/booking-rules'
import { taka } from '@/lib/format'
import { acLabel, holdNumbers, isNumberTaken, matchesRoom, roomKinds, roomOffer, stayQuery } from '@/lib/rooms'
import { paymentMethods } from '@/lib/payments'
import useStay from '@/lib/use-stay'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

// children: the numbers of the rooms. Without them, one button selects this type of room.
function RoomCard({ room, selected, offer, nights, onSelect, onPhoto, children }) {
  const photo = room.photos[0]
  return (
    <li className={`overflow-hidden rounded-3xl border-2 bg-surface transition-[border-color,box-shadow] duration-300 sm:grid sm:grid-cols-[15rem_1fr] ${selected ? 'border-brand-600 shadow-lift' : 'border-brand-100 hover:border-brand-200 hover:shadow-lift'}`}>
      <div className="relative aspect-[3/2] overflow-hidden bg-brand-100 sm:aspect-auto sm:min-h-56">
        {photo ? (
          <button type="button" onClick={() => onPhoto(photo.id)} aria-label={`Open photos of ${room.name}`} className="group absolute inset-0 cursor-zoom-in focus-visible:-outline-offset-4">
            <Image src={photo.url} alt={photo.caption} fill sizes="(min-width: 640px) 17rem, 100vw" className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
            {room.photos.length > 1 && <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-sm font-medium text-white"><Icon name="photo" className="size-4" />{room.photos.length} photos</span>}
          </button>
        ) : <RoomArt seed={room.id} />}
      </div>
      <div className="flex min-w-0 flex-col p-5">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <h3 className="min-w-0 break-words text-xl font-bold">{room.name}</h3>
          <p><strong className="text-xl">{taka(room.price_bdt)}</strong> <span className="text-sm text-brand-900/75">per night</span></p>
        </div>
        <ul className="mt-3 grid gap-x-4 gap-y-2 border-y border-brand-100 py-3 text-sm font-medium min-[26rem]:grid-cols-2">
          {[['users', `Up to ${plural(room.max_guests, 'guest')}`], ['bed', room.beds], ['tag', roomKinds[room.kind]], ['snow', acLabel(room)]].filter(([, text]) => text).map(([icon, text]) => (
            <li key={icon} className="flex min-w-0 items-center gap-2"><Icon name={icon} className="size-5 shrink-0 text-brand-700" /><span className="min-w-0 break-words">{text}</span></li>
          ))}
        </ul>
        {room.facilities.length > 0 && <div className="mt-3"><Facilities names={room.facilities} /></div>}
        {room.description && <p className="mt-3 whitespace-pre-line break-words text-brand-900/75">{room.description}</p>}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
          <div>
            {room.weekend_price_bdt && <p className="text-sm text-brand-900/75">{taka(room.weekend_price_bdt)} on Thursday and Friday</p>}
            {offer && (offer.problem
              ? <p className="mt-1 text-sm font-medium text-red-800">{offer.problem}</p>
              : <p className="mt-1 text-sm font-medium text-brand-800">{taka(offer.total)} for {plural(nights, 'night')}, {offer.free} left</p>)}
          </div>
          {!children && <button type="button" aria-pressed={selected} aria-label={`${selected ? 'Selected' : 'Select'}: ${room.name}`} onClick={onSelect} className={`btn ${selected ? 'btn-secondary' : 'btn-primary'}`}>
            {selected ? <><Icon name="check" />Selected</> : 'Select room'}
          </button>}
        </div>
      </div>
      {children && <div className="border-t-2 border-dashed border-brand-200 bg-brand-50 p-4 sm:col-span-2">{children}</div>}
    </li>
  )
}

// The rooms of a partner hotel. Choosing one opens its calendar, where the visitor picks the days and sees the total.
// rooms: with `photos` and `facilities` as lists. days: from getAvailability() for the months in loaded. stay.checkIn may be null.
// payMethods: how the hotel takes payments. Without one, it cannot be booked here.
export default function RoomBooking({ hotelId, payMethods, rooms, days, loaded, stay, roomId, today, search }) {
  const [query, setQuery] = useState(search)
  const [chosenId, setChosenId] = useState(roomId)
  const [guests, setGuests] = useState(stay.guests)
  const [count, setCount] = useState(stay.rooms)
  const [picks, setPicks] = useState(() => stay.numbers.filter((number) => rooms.find(({ id }) => id === roomId)?.numbers?.includes(number)))
  const [openId, setOpenId] = useState(null)
  const panel = useRef(null)

  const room = rooms.find(({ id }) => id === chosenId)
  // Rooms with numbers are counted by the chosen numbers, and before that by what the guests need.
  const countOf = (option) => (!option?.numbers?.length ? count : (option.id === chosenId && picks.length) || Math.min(MAX_ROOMS, Math.ceil(guests / option.max_guests)))
  const adjust = useCallback((all) => holdNumbers(all, chosenId, picks), [chosenId, picks])

  const picked = useStay({ hotelId, days, loaded, initial: { checkIn: stay.checkIn, checkOut: stay.checkOut }, roomId: chosenId, count: countOf(room), today, adjust })
  const { checkIn, checkOut, nights, known } = picked
  const shown = rooms.filter((option) => matchesRoom(option, query))

  const offerOf = (option) => {
    if (!nights) return null
    const offer = roomOffer(option, known, { checkIn, checkOut, guests, rooms: countOf(option), numbers: option.id === chosenId ? picks : [] })
    return offer.nights.length === nights ? offer : null
  }
  const offer = room && offerOf(room)
  const ready = !room?.numbers?.length || picks.length > 0
  const payable = !payMethods || payMethods.length > 0
  const bookLabel = picks.length ? `Book room ${picks.join(', ')}` : 'Book this room'

  function select(option) {
    if (option.id === chosenId) return
    setChosenId(option.id)
    setPicks([])
    picked.setHint(null)
    setCount((value) => Math.min(MAX_ROOMS, Math.max(value, Math.ceil(guests / option.max_guests))))
    // On a phone the calendar is below the rooms.
    if (!window.matchMedia('(min-width: 1024px)').matches) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'start' }))
  }
  function toggle(option, number) {
    select(option)
    picked.setHint(null)
    const before = option.id === chosenId ? picks : []
    setPicks(before.includes(number) ? before.filter((other) => other !== number) : [...before, number].slice(-MAX_ROOMS))
  }
  function changeGuests(value) {
    setGuests(value)
    if (room) setCount((current) => Math.min(MAX_ROOMS, Math.max(current, Math.ceil(value / room.max_guests))))
  }
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_25rem]">
      <div className="min-w-0">
      <div className="mb-5 card p-4">
        <RoomSearch id="room-search" value={query} onChange={setQuery} />
        <p role="status" className="mt-3 text-sm">{shown.length === 0 ? 'No room like this here. Try fewer words.' : `${plural(shown.length, 'kind')} of room`}</p>
      </div>
      <ul className="space-y-5">
        {shown.map((option) => (
          <RoomCard key={option.id} room={option} selected={option.id === chosenId} offer={offerOf(option)} nights={nights} onSelect={() => select(option)} onPhoto={setOpenId}>
            {option.numbers?.length > 0 && (
              <>
                <h4 className="mb-2 font-semibold">Choose your room number</h4>
                <RoomNumbers
                  name={option.name} numbers={option.numbers} picked={option.id === chosenId ? picks : []} hasDates={nights > 0} onToggle={(number) => toggle(option, number)}
                  isTaken={(number) => nights > 0 && isNumberTaken(known, option.id, number, checkIn, checkOut)}
                />
              </>
            )}
          </RoomCard>
        ))}
      </ul>
      </div>

      <section ref={panel} id="calendar" aria-label="Choose your days" className="scroll-mt-8 overflow-hidden rounded-3xl border border-brand-100 bg-surface shadow-lift lg:sticky lg:top-32 lg:max-h-[calc(100svh-9rem)] lg:overflow-y-auto">
        {!room ? (
          <div className="px-5 py-10 text-center">
            <span className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-700"><Icon name="calendar" className="size-8" /></span>
            <h3 className="text-xl font-bold">Select a room</h3>
            <p className="mt-1 text-brand-900/75">Tap a room and its calendar opens here, with free days in green and full days in red.</p>
          </div>
        ) : (
          <>
            {/* The head of the panel looks like the key card of the room. */}
            <div className="flex items-center justify-between gap-4 bg-[#083a45] px-5 py-4">
              <h3 className="min-w-0 break-words text-xl font-bold text-white">{room.name}{picks.length > 0 && <span className="block text-base font-semibold text-[#ffd066]">{picks.length === 1 ? 'Room' : 'Rooms'} {picks.join(', ')}</span>}</h3>
              <span aria-hidden="true" className="grid h-8 w-11 shrink-0 grid-cols-3 gap-px overflow-hidden rounded-md bg-[#083a45] ring-2 ring-[#ffb627]">{Array.from({ length: 6 }, (_, index) => <span key={index} className="bg-[#ffd066]" />)}</span>
            </div>
            <div className="p-4 sm:p-5">
            <h4 className="mb-3 flex items-center gap-3 font-bold"><StepMark>2</StepMark>Choose your days</h4>
            <StayDays stay={picked} />
            <div className="mt-3 space-y-2 border-t border-brand-100 pt-3">
              <Stepper label="Guests" value={guests} max={50} onChange={changeGuests} />
              {!room.numbers?.length && <Stepper label="Rooms" value={count} max={MAX_ROOMS} onChange={setCount} />}
            </div>
            <div className="mt-4 border-t-2 border-dashed border-brand-200 pt-4">
              <h4 className="mb-3 flex items-center gap-3 font-bold"><StepMark>3</StepMark>Pay half to book</h4>
              {offer && (
                <p className="mb-3 flex items-baseline justify-between gap-3">
                  <span className="text-sm text-brand-900/75">{plural(nights, 'night')}, {plural(countOf(room), 'room')}</span>
                  <strong className="text-2xl">{taka(offer.total)}</strong>
                </p>
              )}
              {!ready && <p className="mb-3 text-sm font-medium">Tap a room number to choose your room.</p>}
              {offer?.problem && <p role="alert" className="mb-3 text-sm font-medium text-red-800">{offer.problem}</p>}
              {offer && !offer.problem && ready && payable
                ? <Link href={`/hotels/${hotelId}/book?room=${room.id}&${stayQuery({ checkIn, checkOut, guests, rooms: countOf(room), numbers: picks })}`} className="btn btn-primary min-h-12 w-full">{bookLabel}</Link>
                : <button type="button" disabled className="btn btn-primary min-h-12 w-full">{bookLabel}</button>}
              <p className="mt-2 text-center text-sm text-brand-900/75">{payable ? `Pay half now${payMethods ? ` with ${payMethods.map((method) => paymentMethods[method]).join(' or ')}` : ''} to book, and half at check-out.` : 'This hotel does not take online payments yet, so it cannot be booked here.'}</p>
            </div>
            </div>
          </>
        )}
      </section>
      <PhotoDialog photos={rooms.find(({ photos }) => photos.some(({ id }) => id === openId))?.photos ?? []} openId={openId} onChange={setOpenId} />
    </div>
  )
}
