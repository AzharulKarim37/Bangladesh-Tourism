import Image from 'next/image'
import BudgetSummary from './BudgetSummary'
import CoverArt from './CoverArt'
import Icon from './Icon'
import RoadMap from './RoadMap'
import RouteLegs from './RouteLegs'
import Schedule from './Schedule'
import { coverOf } from '@/lib/covers'
import { accommodationTypes, divisions, formatDay, transportModes, travelStyles } from '@/lib/format'
import { readFoods } from '@/lib/spots'
import { getTravelInfo } from '@/lib/travel-info'
import { entriesOfDay, readLines } from '@/lib/trip-entries'
import { describeTrip } from '@/lib/trip-view'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

function PlacePhoto({ place, className, sizes }) {
  const photo = coverOf(place)
  return (
    <div className={`relative overflow-hidden bg-brand-100 ${className}`}>
      {photo
        ? <Image src={photo.url} alt={photo.alt_text} fill sizes={sizes} loading="eager" className="object-cover" />
        : <CoverArt category={place.category.slug} seed={place.id} />}
    </div>
  )
}

// One place of the day. showSpots: names what to see there, when the schedule does not.
function DayPlace({ item: { place, note }, number, showSpots }) {
  if (!place) return <p className="text-brand-900/75">This place is no longer available</p>
  const foods = readFoods(place.famous_food).map(({ name }) => name).slice(0, 4)
  const spots = place.attractions.map(({ name }) => name).slice(0, 5)
  return (
    <div className="break-inside-avoid">
      <div className="flex items-start gap-4">
        <PlacePhoto place={place} sizes="7rem" className="h-20 w-28 shrink-0 rounded-xl" />
        <div className="min-w-0">
          <p className="text-lg leading-snug">
            <strong>{number}. {place.name}</strong>
            <span className="block text-sm text-brand-900/75">{place.district}, {divisions[place.division]}</span>
          </p>
          {note && <p className="mt-1 break-words text-sm">{note}</p>}
        </div>
      </div>
      {showSpots && (spots.length > 0 || foods.length > 0) && (
        <dl className="mt-3 space-y-1 text-sm">
          {spots.length > 0 && <div><dt className="inline font-semibold">Things to see: </dt><dd className="inline">{spots.join(', ')}</dd></div>}
          {foods.length > 0 && <div><dt className="inline font-semibold">Food to try: </dt><dd className="inline">{foods.join(', ')}</dd></div>}
        </dl>
      )}
    </div>
  )
}

function Tips({ places }) {
  const withTips = places.filter((place) => place.visiting_tips)
  if (withTips.length === 0) return null
  return (
    <section className="card break-inside-avoid p-5">
      <h2 className="mb-2 text-lg font-semibold">Tips for the places</h2>
      <dl className="space-y-3">
        {withTips.map((place) => (
          <div key={place.id}><dt className="font-medium">{place.name}</dt><dd className="whitespace-pre-line text-sm">{place.visiting_tips}</dd></div>
        ))}
      </dl>
    </section>
  )
}

// The whole trip on one page, without anything to edit. Narrow enough for the map to fit on A4 paper.
export default async function TripPlan({ trip, roadUrl }) {
  const [{ stops, roadKm, legs, budget, budgetInput, points }, { contacts }] = await Promise.all([describeTrip(trip), getTravelInfo()])
  const numbers = new Map(stops.map((stop, index) => [stop.id, index + 1]))
  const places = [...new Map(stops.map(({ place }) => [place.id, place])).values()]
  const bring = readLines(trip.plan_bring)
  const facts = [
    ['season', trip.start_date ? `${formatDay(trip.start_date)} to ${formatDay(trip.start_date, trip.days - 1)}` : 'Any date'],
    ['flag', plural(trip.days, 'day')],
    ['walk', plural(trip.travelers, 'traveler')],
    ['pin', `From ${trip.start.name}`],
    [trip.transport_mode, transportModes[trip.transport_mode]],
    ['bed', accommodationTypes[trip.accommodation_type]],
    ['star', `${travelStyles[trip.travel_style]} style`],
  ].filter(([, text]) => text)

  return (
    <article className="mx-auto max-w-[42.5rem] space-y-6 print:space-y-4">
      <header>
        <p className="hidden font-bold text-bloom-600 print:block">Bangladesh Tourism</p>
        {places.length > 0 && <PlacePhoto place={places[0]} sizes="(min-width: 44rem) 42.5rem, 100vw" className="mb-5 h-56 rounded-3xl sm:h-72 print:h-48" />}
        <h1 className="break-words page-title">{trip.title}</h1>
        {trip.plan_intro && <p className="mt-3 whitespace-pre-line break-words text-lg leading-relaxed">{trip.plan_intro}</p>}
        <ul aria-label="About this trip" className="mt-4 flex flex-wrap gap-2">
          {facts.map(([icon, text]) => (
            <li key={text} className="flex items-center gap-2 rounded-full bg-brand-50 px-3.5 py-1.5 text-sm font-medium"><Icon name={icon} className="size-4 text-bloom-600" />{text}</li>
          ))}
        </ul>
      </header>

      {stops.length > 0 && (
        <section aria-label="Map of the trip" className="break-inside-avoid">
          <RoadMap url={roadUrl} points={points} roundTrip className="h-80" />
        </section>
      )}

      <section>
        <h2 className="mb-3 text-2xl font-bold">Day by day</h2>
        <ol className="space-y-4">
          {Array.from({ length: trip.days }, (_, index) => index + 1).map((day) => {
            const items = trip.items.filter((item) => item.day_number === day)
            const entries = entriesOfDay(trip.entries, day)
            return (
              <li key={day} className="card p-5">
                <h3 className="mb-3 text-xl font-bold">
                  Day {day}{trip.start_date && <span className="text-base font-normal text-brand-900/75">, {formatDay(trip.start_date, day - 1)}</span>}
                </h3>
                {items.length === 0 && entries.length === 0 && <p className="text-sm text-brand-900/75">Nothing planned</p>}
                {items.length > 0 && (
                  <div className="space-y-4">
                    {items.map((item) => <DayPlace key={item.id} item={item} number={numbers.get(item.id)} showSpots={entries.length === 0} />)}
                  </div>
                )}
                <Schedule entries={entries} />
              </li>
            )
          })}
        </ol>
      </section>

      {budget && <div className="break-inside-avoid"><BudgetSummary budget={budget} note={trip.budget_note} {...budgetInput} /></div>}

      {bring.length > 0 && (
        <section className="card break-inside-avoid p-5">
          <h2 className="mb-3 text-lg font-semibold">What to bring</h2>
          <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {bring.map((thing, index) => (
              <li key={index} className="flex gap-2.5 break-words"><span aria-hidden="true" className="mt-1 size-4 shrink-0 rounded border-2 border-brand-600" /><span className="min-w-0">{thing}</span></li>
            ))}
          </ul>
        </section>
      )}
      {trip.plan_notes && (
        <section className="break-inside-avoid rounded-2xl bg-sun-100 p-5">
          <h2 className="mb-2 text-lg font-semibold">Good to know</h2>
          <p className="whitespace-pre-line break-words">{trip.plan_notes}</p>
        </section>
      )}
      <Tips places={places} />
      {stops.length > 0 && <RouteLegs legs={legs} exact={Boolean(roadKm)} />}

      {contacts.length > 0 && (
        <section className="card break-inside-avoid p-5">
          <h2 className="mb-2 text-lg font-semibold">Emergency numbers</h2>
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            {contacts.map(({ id, name, phone }) => <li key={id}>{name}: <strong>{phone}</strong></li>)}
          </ul>
        </section>
      )}
    </article>
  )
}
