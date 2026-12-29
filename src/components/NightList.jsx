import { formatDay, taka } from '@/lib/format'

// What the nights cost: "3 nights × ৳2,500". nights: [{ day, price }] for one room.
export default function NightList({ nights, rooms }) {
  const counts = new Map()
  for (const { price } of nights) counts.set(price, (counts.get(price) ?? 0) + 1)
  const by = rooms > 1 ? ` × ${rooms} rooms` : ''
  return (
    <div className="text-sm">
      <ul className="space-y-1">
        {[...counts].map(([price, count]) => (
          <li key={price} className="flex justify-between gap-4"><span>{count} {count === 1 ? 'night' : 'nights'} × {taka(price)}{by}</span><span>{taka(price * count * rooms)}</span></li>
        ))}
      </ul>
      {counts.size > 1 && (
        <details className="mt-1 print:hidden">
          <summary className="cursor-pointer font-medium">Price for each night</summary>
          <ul className="mt-1 space-y-1">{nights.map(({ day, price }) => <li key={day} className="flex justify-between gap-4"><span>{formatDay(day)}</span><span>{taka(price)}</span></li>)}</ul>
        </details>
      )}
    </div>
  )
}
