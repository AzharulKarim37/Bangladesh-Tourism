import { formatDay, taka } from '@/lib/format'

// Every room type and day: the price for one night, and how many rooms are free.
// days: from getAvailability(). dates: the days to show.
export default function RoomCalendar({ rooms, days, dates }) {
  const byKey = new Map(days.map((entry) => [`${entry.room_id} ${entry.day}`, entry]))
  return (
    <div className="relative overflow-x-auto card" tabIndex={0} role="region" aria-label="Free rooms for each day">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-brand-100">
            <th scope="col" className="sticky left-0 z-10 min-w-32 bg-surface p-3 text-left">Room</th>
            {dates.map((date) => <th key={date} scope="col" className="min-w-20 p-2 font-medium">{formatDay(date).replace(/ \d{4}$/, '')}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-100">
          {rooms.map((room) => (
            <tr key={room.id}>
              <th scope="row" className="sticky left-0 z-10 max-w-44 break-words bg-surface p-3 text-left">{room.name}</th>
              {dates.map((date) => {
                const entry = byKey.get(`${room.id} ${date}`)
                if (!entry || entry.free === 0) return <td key={date} className="border-l-2 border-surface bg-red-100 p-2 text-center font-medium text-red-900">Full</td>
                return (
                  <td key={date} className="border-l-2 border-surface bg-green-100 p-2 text-center text-green-900 dark:bg-green-900 dark:text-green-100">
                    <span className="block font-semibold">{taka(entry.price)}</span>
                    <span>{entry.free} free</span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
