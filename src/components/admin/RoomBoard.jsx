import { numbersOf } from '@/lib/rooms'

// Which numbered rooms are in use tonight, and by whom.
export default function RoomBoard({ rooms, bookings, today }) {
  const numbered = rooms.filter((room) => room.numbers?.length)
  if (!numbered.length) return null
  const guests = new Map()
  for (const row of bookings) {
    if (row.checked_out_at || row.no_show_at || row.check_in > today || (row.check_out <= today && !row.checked_in_at)) continue
    for (const number of numbersOf(row.room_numbers)) guests.set(`${row.room_id} ${number}`, row)
  }
  return (
    <section id="board" className="mt-8">
      <h2 className="mb-3 text-2xl font-bold">Rooms tonight</h2>
      <div className="space-y-4 card p-4">
        {numbered.map((room) => (
          <div key={room.id}>
            <h3 className="mb-2 break-words font-semibold">{room.name}</h3>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2">
              {room.numbers.map((number) => {
                const row = guests.get(`${room.id} ${number}`)
                return (
                  <li key={number} className={`rounded-xl px-3 py-2 ${row ? 'bg-red-100 text-red-900' : 'bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100'}`}>
                    <strong>{number}</strong><span className="block truncate text-sm">{row ? row.guest_name ?? 'Guest' : 'Free'}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
