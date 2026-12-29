import Link from 'next/link'
import DestinationCard from '@/components/DestinationCard'
import FilterForm from '@/components/FilterForm'
import HomeSlides from '@/components/HomeSlides'
import Icon from '@/components/Icon'
import Map from '@/components/Map'
import { fitsBudget } from '@/lib/budget'
import { coverOf, homeSlides } from '@/lib/covers'
import { getDestinations } from '@/lib/destinations'
import { filterDestinations, filterOptions, readFilters, readTripSearch } from '@/lib/explore'
import { formatDay, taka, transportModes, travelStyles } from '@/lib/format'
import { readFoods } from '@/lib/spots'
import { getChosenStart } from '@/lib/start-choice'
import { findStart } from '@/lib/starts'
import { getTripCosts } from '@/lib/trip-costs'

const tools = [
  ['/journey', 'route', 'Compare routes', 'Every way to get there, step by step, with times and fares.'],
  ['/transport', 'bus', 'Find buses and trains', 'Compare bus companies and see which trains run on your day.'],
  ['/budget', 'money', 'Know the cost', 'Fares, rooms and food for your whole group.'],
  ['/recommendations', 'star', 'Get ideas', 'Tell us what you like and see the places that match.'],
]

const count = (number, word) => `${number} ${word}${number === 1 ? '' : 's'}`

export default async function HomePage({ searchParams }) {
  const params = await searchParams
  const filters = readFilters(params)
  const trip = readTripSearch(params)
  const [all, chosenStart] = await Promise.all([getDestinations(), getChosenStart(params.from)])
  const start = findStart(chosenStart)

  const matches = filterDestinations(all, filters)
  // Every place is sent, so the road distances are asked only once for each town.
  const costs = trip.active ? await getTripCosts(all, { start, ...trip }) : null
  const cheapestFirst = costs && matches.toSorted((a, b) => costs.get(a.id).total[0] - costs.get(b.id).total[0])
  const places = costs
    ? (filters.sort === 'cost' ? cheapestFirst : matches).filter((place) => fitsBudget(costs.get(place.id).total, trip))
    : matches
  const tripText = `${count(trip.days, 'day')} from ${start.name} by ${transportModes[trip.transportMode].toLowerCase()}, for ${count(trip.travelers, 'traveler')}, in ${travelStyles[trip.travelStyle].toLowerCase()} style${trip.startDate ? `, starting ${formatDay(trip.startDate)}` : ''}`

  const { categories, interests } = filterOptions(all)
  const searching = Boolean(costs || filters.q || filters.division || filters.category || filters.interest || filters.sort)
  const points = places.map((place) => {
    const { id, name, slug, district, latitude, longitude, famous_food: food } = place
    return {
      id, name, latitude, longitude, note: district, href: `/destinations/${slug}`,
      image: coverOf(place), food: readFoods(food).map((item) => item.name).join(', '),
    }
  })

  return (
    <>
      <HomeSlides photos={homeSlides(all)}>
        <h1 className="max-w-2xl text-4xl font-extrabold text-white sm:text-6xl">Explore Bangladesh</h1>
        <p className="mt-4 max-w-md text-lg text-white sm:text-xl">Find beaches, hills, forests and historic places, and plan the whole trip in one place.</p>
      </HomeSlides>
      <FilterForm filters={filters} trip={trip} start={start} categories={categories} interests={interests} />

      <nav aria-label="Kinds of places" className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {[['', 'All'], ...categories].map(([slug, name]) => (
          <Link
            key={slug} href={slug ? `/?category=${slug}#places` : '/#places'} aria-current={!costs && filters.category === slug ? 'true' : undefined}
            className="btn btn-secondary min-h-10 shrink-0 px-4 py-1.5 font-medium aria-[current=true]:border-brand-800 aria-[current=true]:bg-brand-800 aria-[current=true]:text-surface"
          >
            {slug && <Icon name={slug} />}{name}
          </Link>
        ))}
      </nav>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="places" className="scroll-mt-4 text-2xl font-bold sm:text-3xl">{searching ? 'Matching places' : 'All destinations'}</h2>
          <p role="status" className="mt-1 text-brand-900/75">
            {count(places.length, 'destination')}{costs && `. Costs are for ${tripText}.`}
          </p>
        </div>
        {searching && <Link href="/" scroll={false} className="btn btn-secondary btn-small"><Icon name="close" className="size-4" />Clear</Link>}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1fr_1.05fr]">
        <section aria-label="Map of destinations" className="isolate h-72 overflow-hidden rounded-2xl border border-brand-100 lg:sticky lg:top-20 lg:order-last lg:h-[calc(100dvh-6rem)]">
          <Map points={points} />
        </section>

        {places.length === 0 ? (
          <p className="lg:col-span-2">
            {costs && matches.length > 0
              ? `No places fit this budget. The cheapest that matches your other choices is ${cheapestFirst[0].name}, from ${taka(costs.get(cheapestFirst[0].id).total[0])}.`
              : 'No places match your search. Try fewer filters or a different word.'}
          </p>
        ) : (
          <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:col-span-2">
            {places.map((place) => <DestinationCard key={place.id} place={place} trip={costs && { budget: costs.get(place.id), days: trip.days }} />)}
          </ul>
        )}
      </div>

      <section className="mt-20">
        <h2 className="mb-6 text-2xl font-bold sm:text-3xl">Found a place? Plan the rest</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map(([href, icon, title, text]) => (
            <div key={href} className="card card-link relative p-6">
              <Icon name={icon} className="mb-4 size-7 text-bloom-600" />
              <h3 className="text-lg font-bold"><Link href={href} className="after:absolute after:inset-0 after:rounded-2xl">{title}</Link></h3>
              <p className="mt-1 text-brand-900/75">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
