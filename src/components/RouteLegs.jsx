import { longDays, travelHours } from '@/lib/route'

const wholeKm = (km) => Math.round(km).toLocaleString('en-US')

// legs: from describeLegs(). A road that is used twice is counted twice.
export default function RouteLegs({ legs, exact }) {
  const days = [...new Set(legs.map(({ day }) => day))]
  return (
    <section className="card p-4">
      <h2 className="text-lg font-semibold">Distances by road</h2>
      {days.map((day) => (
        <div key={day} className="mt-3">
          <h3 className="text-sm font-semibold text-bloom-600">Day {day}</h3>
          <ol className="divide-y divide-brand-100">
            {legs.filter((leg) => leg.day === day).map(({ from, to, km, total, passes }) => (
              <li key={total} className="flex justify-between gap-4 py-2">
                <span className="min-w-0">
                  {from.name} to {to.name}
                  {passes && <span className="block text-sm text-brand-900/75">Passes near {passes.name}</span>}
                </span>
                <span className="shrink-0 text-right">
                  {wholeKm(km)} km
                  <span className="block text-sm text-brand-900/75">{wholeKm(total)} so far</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <p className="mt-2 flex justify-between gap-4 border-t border-brand-200 pt-2 font-medium">
        <span>Total</span><span>{wholeKm(legs.at(-1).total)} km</span>
      </p>
      <p className="text-sm text-brand-900/75">About {travelHours(legs.at(-1).total)} hours of travel. Every leg is counted each time.</p>
      {longDays(legs).map(({ day, km }) => (
        <p key={day} className="mt-3 rounded-lg bg-amber-100 p-2.5 text-sm text-amber-900">
          Day {day} has {wholeKm(km)} km, about {travelHours(km)} hours of travel. Add a day to the trip, or move a place to another day.
        </p>
      ))}
      {!exact && <p className="mt-2 text-sm text-brand-900/75">These are estimates, because road distances are not available right now.</p>}
    </section>
  )
}
