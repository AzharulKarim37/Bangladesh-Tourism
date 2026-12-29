import ActionButton from './ActionButton'
import { MIN_SAVING_KM, travelHours } from '@/lib/route'

const wholeKm = (km) => Math.round(km).toLocaleString('en-US')

// One order of the trip, with the distance of every leg.
function Order({ title, legs, best = false }) {
  return (
    <div className={`rounded-xl border bg-surface p-4 ${best ? 'border-2 border-brand-800' : 'border-brand-200'}`}>
      <h3 className="font-semibold">{title}</h3>
      <p className="mb-3"><strong className="text-2xl">{wholeKm(legs.at(-1).total)} km</strong>, about {travelHours(legs.at(-1).total)} hours of travel</p>
      <p className="font-medium">{legs[0].from.name}</p>
      <ol>
        {legs.map(({ to, km, day, passes }, index) => (
          <li key={index}>
            <p className="ml-1.5 border-l-2 border-brand-200 py-1 pl-4 text-sm text-brand-900/75">
              {wholeKm(km)} km{passes && `, passes near ${passes.name}`}
            </p>
            <p className="font-medium">{to.name}{index < legs.length - 1 && <span className="font-normal text-brand-900/75"> (Day {day})</span>}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}

// Always shown, so users know that the order of their trip is checked.
// suggestion is null when no clearly shorter order was found. legs and newLegs come from describeLegs().
export default function RouteSuggestion({ start, stopCount, suggestion, legs, newLegs, action }) {
  const closest = suggestion?.closest
  return (
    <section className={`mb-8 rounded-2xl border p-4 ${suggestion ? 'border-brand-800 bg-brand-50' : 'border-brand-200'}`}>
      <h2 className="text-lg font-semibold">Smart route</h2>
      {stopCount < 2 && <p className="mt-1">Add at least two places, and we will look for the shortest order to visit them.</p>}
      {stopCount >= 2 && !suggestion && (
        <p className="mt-1">
          Your order is already good: {wholeKm(legs.at(-1).total)} km in total, with every leg counted. We found no other order that saves {MIN_SAVING_KM} km or more.
        </p>
      )}
      {suggestion && (
        <>
          <p className="mt-1">
            Shorter route found: this order saves about <strong>{wholeKm(suggestion.saving)} km</strong> and {travelHours(suggestion.saving)} {travelHours(suggestion.saving) === 1 ? 'hour' : 'hours'} on the road.
            {closest && ` ${closest.from.name} and ${closest.to.name} are only ${wholeKm(closest.km)} km apart, so visit them one after the other.`}
          </p>
          <div className="my-4 grid gap-4 sm:grid-cols-2">
            <Order title="Your order" legs={legs} />
            <Order title="Better order" legs={newLegs} best />
          </div>
          <p className="mb-3 text-sm text-brand-900/75">
            Every leg is counted each time you travel it, including the way back to {start.name}. Hours are rough estimates. Some places will change days, and your notes move with them.
          </p>
          <ActionButton action={action}>Use this order</ActionButton>
        </>
      )}
    </section>
  )
}
