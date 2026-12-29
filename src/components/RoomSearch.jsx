'use client'

import Icon from './Icon'
import { quickRooms, togglesOn, toggleWord } from '@/lib/rooms'

// A search field for kinds of rooms, with buttons for the usual ones.
// onPick: called after a button changed the text, for forms that send it right away.
export default function RoomSearch({ id, value, onChange, onPick }) {
  return (
    <div className="@container">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">What kind of room?</label>
      <div className="grid gap-3 @4xl:grid-cols-[1fr_auto] @4xl:items-center">
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-brand-700" />
        <input id={id} name="q" type="search" value={value} onChange={(event) => onChange(event.target.value)} maxLength={80} autoComplete="off" placeholder="Deluxe, single, double, AC, non-AC…" className="w-full field !pl-12" />
      </div>
      <div role="group" aria-label="Usual kinds of rooms" className="flex flex-wrap gap-2">
        {quickRooms.map((name) => {
          const on = togglesOn(value, name)
          return (
            <button key={name} type="button" aria-pressed={on} onClick={() => { const next = toggleWord(value, name); onChange(next); onPick?.(next) }} className={`btn btn-small ${on ? 'bg-brand-800 text-surface' : 'btn-secondary'}`}>{name}</button>
          )
        })}
      </div>
      </div>
    </div>
  )
}
