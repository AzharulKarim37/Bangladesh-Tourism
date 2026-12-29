import Icon from './Icon'
import { formatDay, taka } from '@/lib/format'
import { addDays } from '@/lib/seasons'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const arrow = 'flex size-11 cursor-pointer items-center justify-center rounded-full hover:bg-brand-50 disabled:cursor-default disabled:opacity-30'

export const addMonths = (month, count) => {
  const date = new Date(`${month}-01T00:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() + count)
  return date.toISOString().slice(0, 7)
}

// One month of a room type: green days are free, red days are full.
// days: Map of day → { price, free }, or undefined while the month loads. rooms: how many the visitor needs.
export default function DayPicker({ month, onMonth, days, rooms, today, last, checkIn, checkOut, onPick }) {
  const first = `${month}-01`
  const length = Number(addDays(`${addMonths(month, 1)}-01`, -1).slice(8))
  const dates = Array.from({ length }, (_, index) => addDays(first, index))
  const offset = new Date(`${first}T00:00:00Z`).getUTCDay()

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => onMonth(addMonths(month, -1))} disabled={month <= today.slice(0, 7)} aria-label="Previous month" className={arrow}><Icon name="arrow" className="size-5 rotate-180" /></button>
        <p aria-live="polite" className="text-lg font-bold">{monthFormat.format(new Date(`${first}T00:00:00Z`))}</p>
        <button type="button" onClick={() => onMonth(addMonths(month, 1))} disabled={month >= last.slice(0, 7)} aria-label="Next month" className={arrow}><Icon name="arrow" /></button>
      </div>
      <div aria-hidden="true" className="mb-1 grid grid-cols-7 gap-1 text-center text-sm text-brand-900/75">{weekdays.map((name) => <span key={name}>{name}</span>)}</div>
      <div className={`grid grid-cols-7 gap-1 ${days ? '' : 'motion-safe:animate-pulse'}`}>
        {dates.map((date, index) => {
          const start = index === 0 ? { gridColumnStart: offset + 1 } : undefined
          const number = Number(date.slice(8))
          const entry = days?.get(date)
          if (!entry || date < today || date > last) {
            return <span key={date} style={start} className="flex h-14 items-start justify-center rounded-xl bg-brand-50 pt-1.5 text-brand-900/75"><span className={date < today ? 'line-through' : ''}>{number}</span></span>
          }
          const full = entry.free < rooms
          const isEnd = date === checkIn || date === checkOut
          const between = checkOut && date > checkIn && date < checkOut
          const look = isEnd ? 'bg-brand-800 text-surface'
            : between ? 'bg-sun-400 text-ink'
              : full ? 'bg-red-100 text-red-900' : 'bg-green-100 text-green-900 hover:bg-green-200 dark:bg-green-900 dark:text-green-100 dark:hover:bg-green-800'
          const state = full ? (entry.free ? `only ${entry.free} free` : 'full') : `${entry.free} free`
          return (
            <button
              key={date} type="button" style={start} onClick={() => onPick(date)} aria-pressed={isEnd || Boolean(between)}
              aria-label={`${formatDay(date)}: ${taka(entry.price)}, ${state}${date === checkIn ? ', check-in' : date === checkOut ? ', check-out' : ''}`}
              className={`flex h-14 min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl leading-tight transition-colors ${look}`}
            >
              <span className="font-bold">{number}</span>
              <span className="text-xs">{date === checkIn ? 'In' : date === checkOut ? 'Out' : full ? (entry.free ? `${entry.free} left` : 'Full') : entry.price.toLocaleString('en-IN')}</span>
            </button>
          )
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <li className="flex items-center gap-1.5"><span className="size-4 rounded bg-green-100 ring-1 ring-green-700 dark:bg-green-900" />Available</li>
        <li className="flex items-center gap-1.5"><span className="size-4 rounded bg-red-100 ring-1 ring-red-700" />Not available</li>
        <li className="flex items-center gap-1.5"><span className="size-4 rounded bg-sun-400" />Your stay</li>
      </ul>
    </div>
  )
}
