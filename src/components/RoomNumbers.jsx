'use client'

import Icon from './Icon'

// "501" is on floor 5 and "1204" on floor 12. Other numbers, such as "A-1", stay together without a floor.
function byFloor(numbers) {
  if (!numbers.every((number) => /^\d{3,4}$/.test(number))) return [[null, numbers]]
  return [...Map.groupBy(numbers, (number) => Number(number.slice(0, -2)))].sort((a, b) => a[0] - b[0])
}

// The rooms of one type as doors, floor by floor. picked: the chosen numbers.
// isTaken(number): booked on the chosen days. hasDates: without days, nothing is known to be booked.
export default function RoomNumbers({ name, numbers, picked, isTaken, hasDates, onToggle }) {
  return (
    <div className="max-h-[34rem] space-y-4 overflow-y-auto p-1">
      {byFloor(numbers).map(([floor, doors]) => (
        <div key={floor ?? 'all'} className={floor === null ? '' : 'sm:grid sm:grid-cols-[4.5rem_1fr] sm:gap-3'}>
          {floor !== null && <p className="mb-2 text-sm font-semibold text-brand-900/75 sm:mb-0 sm:pt-2">Floor {floor}</p>}
          <ul aria-label={`Rooms: ${name}${floor === null ? '' : `, floor ${floor}`}`} className="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2.5">
            {doors.map((number) => {
              const chosen = picked.includes(number)
              const taken = isTaken(number)
              const look = taken ? 'border-red-300 bg-red-100 text-red-900'
                : chosen ? 'border-brand-800 bg-brand-800 text-surface'
                  : 'cursor-pointer border-green-300 bg-green-100 text-green-900 hover:border-green-700 hover:shadow-lift dark:border-green-700 dark:bg-green-900 dark:text-green-100'
              return (
                <li key={number} className="border-b-4 border-brand-200">
                  <button type="button" aria-pressed={chosen} disabled={taken && !chosen} onClick={() => onToggle(number)} className={`relative flex min-h-24 w-full flex-col items-center justify-between rounded-t-2xl border-2 border-b-0 px-1.5 pb-2 pt-3 text-center transition-[border-color,background-color,box-shadow] focus-visible:-outline-offset-3 ${look}`}>
                    <span className="block font-bold leading-tight"><span className="text-sm font-medium">Room </span><span className={`block break-all ${number.length > 5 ? 'text-base' : 'text-xl'}`}>{number}</span></span>
                    <span className="flex items-center gap-1 text-sm">{chosen && <Icon name="check" className="size-4 shrink-0" />}{taken ? 'Booked' : chosen ? 'Selected' : hasDates ? 'Available' : 'Choose'}</span>
                    <span aria-hidden="true" className="absolute right-1.5 top-1/2 size-1.5 rounded-full bg-current opacity-60" />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
