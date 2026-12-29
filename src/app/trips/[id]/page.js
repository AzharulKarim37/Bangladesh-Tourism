import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  addPlace, addSuggestions, applySuggestedRoute, deleteTrip, movePlace, removeEntry, removePlace, saveCosts, saveDetails, saveEntry, shareTrip,
  stopSharing, updateTrip,
} from '../actions'
import ActionButton from '@/components/ActionButton'
import BudgetSummary from '@/components/BudgetSummary'
import DataForm from '@/components/DataForm'
import RoadMap from '@/components/RoadMap'
import RouteLegs from '@/components/RouteLegs'
import RouteSuggestion from '@/components/RouteSuggestion'
import Schedule from '@/components/Schedule'
import ShareTrip from '@/components/ShareTrip'
import { getDestinations } from '@/lib/destinations'
import { formatDay, taka } from '@/lib/format'
import { describeLegs, suggestRoute } from '@/lib/route'
import { costLines, detailFields, entriesOfDay, entryFields, scheduleCosts } from '@/lib/trip-entries'
import { tripFields } from '@/lib/trip-options'
import { describeTrip } from '@/lib/trip-view'
import { getTrip } from '@/lib/trips'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Trip plan' }

export default async function TripPage({ params, searchParams }) {
  const { id } = await params
  const user = await requireUser(`/trips/${encodeURIComponent(id)}`)
  const { question } = await searchParams
  const trip = await getTrip(id)
  if (!trip) notFound()

  const days = Array.from({ length: trip.days }, (_, index) => index + 1)
  const { start } = trip
  const { stops, roadKm, km, legs, budget, budgetInput, points } = await describeTrip(trip)
  const suggestion = suggestRoute(start, stops, km)
  const newLegs = suggestion && describeLegs(start, suggestion.stops, km, trip.days)

  const planned = scheduleCosts(trip.entries)
  const costFields = [
    ...Object.entries(costLines).map(([name, label]) => ({
      name, label, type: 'number', min: 0, wide: true, hint: planned[name] !== undefined ? `Your schedule adds up to ${taka(planned[name])}` : undefined,
    })),
    { name: 'budget_note', label: 'What the price includes (optional)', type: 'textarea', rows: 3, maxLength: 500 },
  ]

  const placeFields = [
    { name: 'destination_id', label: 'Place', type: 'select', options: (await getDestinations()).map((place) => [place.id, place.name]) },
    { name: 'day_number', label: 'Day', type: 'select', options: days.map((day) => [day, `Day ${day}`]) },
    { name: 'note', label: 'Note (optional)', wide: true, maxLength: 500 },
  ]

  return (
    <>
      <Link href="/trips" className="btn btn-soft btn-small"><span aria-hidden="true">←</span> My trips</Link>
      <h1 className="mb-6 mt-3 break-words page-title">{trip.title}</h1>

      {user.role === 'admin' && /^\d{1,15}$/.test(question) && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sun-100 p-4">
          <p className="font-medium">You are making this plan for a user. Add the places, the schedule and your prices, then attach it to your answer.</p>
          <Link href={`/admin/questions/${question}?trip=${trip.id}`} className="btn btn-primary">Attach to my answer</Link>
        </div>
      )}
      {stops.length > 0 && (
        <section aria-label="Map of the trip" className="mb-8">
          <RoadMap url={`/trips/${trip.id}/road`} points={points} roundTrip className="h-80 sm:h-[28rem]" />
        </section>
      )}
      <ShareTrip trip={trip} shareAction={shareTrip.bind(null, trip.id)} stopAction={stopSharing.bind(null, trip.id)} />
      <RouteSuggestion start={start} stopCount={stops.length} suggestion={suggestion} legs={legs} newLegs={newLegs} action={applySuggestedRoute.bind(null, trip.id)} />

      <div className="grid items-start gap-8 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {trip.canSchedule && stops.length > 0 && days.some((day) => entriesOfDay(trip.entries, day).length === 0) && (
            <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="min-w-0 flex-1 basis-60">Fill the empty days with ideas: the journeys, sights, food and nights of your places. The times are only a guide, so change or remove what does not fit.</p>
              <ActionButton action={addSuggestions.bind(null, trip.id)}>Suggest a schedule</ActionButton>
            </div>
          )}
          <ol className="space-y-4">
            {days.map((day) => {
              const items = trip.items.filter((item) => item.day_number === day)
              return (
                <li key={day} className="card p-4">
                  <h2 className="font-semibold">
                    Day {day}{trip.start_date && <span className="font-normal text-brand-900/75">, {formatDay(trip.start_date, day - 1)}</span>}
                  </h2>
                  {items.length === 0 && entriesOfDay(trip.entries, day).length === 0 && <p className="mt-1 text-sm text-brand-900/75">Nothing planned</p>}
                  {items.length > 0 && (
                    <ul className="mt-2 divide-y divide-brand-100">
                      {items.map((item) => (
                        <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                          <div className="min-w-0">
                            {item.place
                              ? <Link href={`/destinations/${item.place.slug}`} className="btn btn-soft btn-small">{item.place.name}</Link>
                              : <span className="text-brand-900/75">This place is no longer available</span>}
                            {item.note && <p className="break-words text-sm">{item.note}</p>}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <ActionButton action={movePlace.bind(null, trip.id, item.id, 'earlier')} label={`Move ${item.place?.name ?? 'place'} earlier`}>↑</ActionButton>
                            <ActionButton action={movePlace.bind(null, trip.id, item.id, 'later')} label={`Move ${item.place?.name ?? 'place'} later`}>↓</ActionButton>
                            <ActionButton danger action={removePlace.bind(null, item.id)} label={`Remove ${item.place?.name ?? 'place'}`}>Remove</ActionButton>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Schedule entries={entriesOfDay(trip.entries, day)}>
                    {(entry) => (
                      <div className="mt-2 flex flex-wrap items-start gap-2">
                        <details className="group open:w-full">
                          <summary className="btn btn-secondary btn-small list-none" aria-label={`Edit ${entry.title}`}>Edit</summary>
                          <div className="panel mt-3 p-4">
                            <DataForm action={saveEntry.bind(null, trip.id, day, entry.id)} fields={entryFields} values={{ ...entry, start_time: entry.start_time?.slice(0, 5) }} idPrefix={`entry-${entry.id}`} />
                          </div>
                        </details>
                        <ActionButton danger action={removeEntry.bind(null, entry.id)} label={`Remove ${entry.title}`}>Remove</ActionButton>
                      </div>
                    )}
                  </Schedule>
                  {trip.canSchedule && (
                    <details className="mt-4 border-t border-brand-100 pt-4">
                      <summary className="btn btn-soft btn-small list-none">Add to day {day}</summary>
                      <div className="mt-4"><DataForm action={saveEntry.bind(null, trip.id, day, null)} fields={entryFields} idPrefix={`day-${day}`} submitLabel="Add" /></div>
                    </details>
                  )}
                </li>
              )
            })}
          </ol>

          <section className="card p-4">
            <h2 className="mb-3 text-lg font-semibold">Add a place</h2>
            <DataForm action={addPlace.bind(null, trip.id)} fields={placeFields} values={{ day_number: 1 }} idPrefix="add" submitLabel="Add to trip" />
          </section>

          {trip.canSchedule && (
            <section className="card p-4">
              <h2 className="mb-3 text-lg font-semibold">Useful details</h2>
              <DataForm action={saveDetails.bind(null, trip.id)} fields={detailFields} values={trip} idPrefix="details" submitLabel="Save details" />
            </section>
          )}

          <details className="card p-4">
            <summary className="cursor-pointer text-lg font-semibold">Trip settings</summary>
            <div className="mt-4 space-y-6">
              <DataForm action={updateTrip.bind(null, trip.id)} fields={tripFields} values={{ ...trip, start_point: start.slug }} idPrefix="trip" />
              <ActionButton danger action={deleteTrip.bind(null, trip.id)} confirm="Delete this trip?">Delete trip</ActionButton>
            </div>
          </details>
        </div>

        <aside className="space-y-6">
          {budget
            ? <BudgetSummary budget={budget} note={trip.budget_note} {...budgetInput} />
            : <p className="panel p-4">Add a place to see the estimated budget.</p>}
          {trip.canSchedule && budget && (
            <details className="card p-4">
              <summary className="cursor-pointer text-lg font-semibold">Set your own prices</summary>
              <p className="mb-4 mt-2 text-sm text-brand-900/75">In taka, for the whole group and all days. Your price replaces the estimate. Leave a line empty to keep its estimate.</p>
              <DataForm action={saveCosts.bind(null, trip.id)} fields={costFields} values={{ ...trip.own_costs, budget_note: trip.budget_note }} idPrefix="costs" submitLabel="Save prices" />
            </details>
          )}
          {stops.length > 0 && <RouteLegs legs={legs} exact={Boolean(roadKm)} />}
        </aside>
      </div>
    </>
  )
}
