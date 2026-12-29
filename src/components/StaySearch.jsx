'use client'

import Form from 'next/form'
import { useRef, useState } from 'react'
import RoomSearch from './RoomSearch'
import Select from './Select'
import { MAX_ROOMS } from '@/lib/booking-rules'
import { MAX_AHEAD, MAX_STAY } from '@/lib/rooms'
import { addDays } from '@/lib/seasons'

function Entry({ name, label, ...props }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={name} name={name} required className="w-full field" {...props} />
    </div>
  )
}

// Asks for the dates and the number of people. The answer is a page address, so it can be shared and reloaded.
// places: [[slug, name]]. search: the kind of room.
export default function StaySearch({ action, stay, today, places, place = '', search }) {
  const form = useRef(null)
  const [query, setQuery] = useState(search)
  const [checkIn, setCheckIn] = useState(stay.checkIn)
  return (
    <Form ref={form} action={action} scroll={false} className="grid items-end gap-4 rounded-3xl border border-brand-100 bg-surface p-5 shadow-lift sm:grid-cols-2 sm:p-6 lg:grid-cols-[1.4fr_1fr_1fr_5rem_5rem_auto]">
      <Select name="place" label="Where" anyLabel="Everywhere" value={place} options={places} />
      <Entry name="in" label="Check-in" type="date" min={today} max={addDays(today, MAX_AHEAD)} defaultValue={stay.checkIn} onChange={(event) => setCheckIn(event.target.value)} />
      {/* The key moves a check-out that would be before the new check-in. */}
      <Entry
        key={checkIn} name="out" label="Check-out" type="date"
        min={checkIn && addDays(checkIn, 1)} max={checkIn && addDays(checkIn, MAX_STAY)}
        defaultValue={!checkIn || stay.checkOut > checkIn ? stay.checkOut : addDays(checkIn, stay.nights)}
      />
      <Entry name="guests" label="Guests" type="number" min={1} max={50} defaultValue={stay.guests} />
      <Entry name="rooms" label="Rooms" type="number" min={1} max={MAX_ROOMS} defaultValue={stay.rooms} />
      <button className="btn btn-primary min-h-12">Show rooms</button>
      <div className="border-t-2 border-dashed border-brand-100 pt-4 sm:col-span-2 lg:col-span-6">
        {/* The form reads the field after React has shown the new text. */}
        <RoomSearch id="q" value={query} onChange={setQuery} onPick={() => setTimeout(() => form.current?.requestSubmit())} />
      </div>
    </Form>
  )
}
