import Form from 'next/form'
import Link from 'next/link'
import DestinationCard from '@/components/DestinationCard'
import NumberInput from '@/components/NumberInput'
import PageHeader from '@/components/PageHeader'
import Select from '@/components/Select'
import { fitsBudget } from '@/lib/budget'
import { getDestinations } from '@/lib/destinations'
import { filterDestinations, filterOptions, readFilters, readTripSearch } from '@/lib/explore'
import { getFavoriteIds } from '@/lib/favorites'
import { divisions, travelStyles } from '@/lib/format'
import { getRecommendations } from '@/lib/recommendations'
import { getChosenStart } from '@/lib/start-choice'
import { findStart } from '@/lib/starts'
import { getTripCosts } from '@/lib/trip-costs'
import { MAX_DAYS, MAX_TRAVELERS } from '@/lib/trip-options'
import { getCurrentUser } from '@/lib/user'

export const metadata = { title: 'Recommended for you' }

const SHOWN = 6

const allowed = (value, options) => (options.some(([option]) => option === value) ? value : null)

export default async function RecommendationsPage({ searchParams }) {
  const params = await searchParams
  const [destinations, user] = await Promise.all([getDestinations(), getCurrentUser()])
  const favoriteIds = user ? await getFavoriteIds() : []
  const { categories, interests } = filterOptions(destinations)
  const divisionOptions = Object.entries(divisions)
  const trip = readTripSearch({ max: params.max, days: params.days, travelers: params.travelers, style: params.style, date: params.date })
  const withBudget = trip.max !== null
  const start = findStart(await getChosenStart())

  const chosen = [params.interest ?? []].flat()
  const preferences = {
    interests: interests.map(([value]) => value).filter((value) => chosen.includes(value)),
    category: allowed(params.category, categories),
    division: allowed(params.division, divisionOptions),
  }
  const hasChoices = preferences.interests.length > 0 || Boolean(preferences.category || preferences.division)
  const canRecommend = hasChoices || favoriteIds.length > 0
  const [ranked, costs] = await Promise.all([
    canRecommend ? getRecommendations({ destinations, preferences, favoriteIds }) : [],
    withBudget ? getTripCosts(destinations, { start, ...trip }) : null,
  ])
  const affordable = (place) => !costs || fitsBudget(costs.get(place.id).total, trip)
  const tripTo = (place) => costs && { budget: costs.get(place.id), days: trip.days }
  const matches = ranked && ranked.filter(({ place }) => affordable(place)).slice(0, SHOWN)
  const popular = matches === null
    ? filterDestinations(destinations, readFilters({ sort: 'popular' })).filter(affordable).slice(0, SHOWN)
    : []

  return (
    <>
      <PageHeader
        title="Recommended for you"
        intro={`Choose what you like and get matching places.${favoriteIds.length > 0 ? ' Your favorites are also taken into account.' : ''}`}
      />

      <Form key={JSON.stringify([preferences, trip])} action="/recommendations" scroll={false} className="mb-8 space-y-4 panel p-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Interests</legend>
          <div className="flex flex-wrap gap-2">
            {interests.map(([value, text]) => (
              <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-brand-200 bg-surface px-3 py-1.5 text-sm has-checked:border-brand-800 has-checked:bg-brand-100">
                <input type="checkbox" name="interest" value={value} defaultChecked={preferences.interests.includes(value)} />{text}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <Select name="category" label="Category" anyLabel="Any category" value={preferences.category ?? ''} options={categories} />
          <Select name="division" label="Division" anyLabel="Any division" value={preferences.division ?? ''} options={divisionOptions} />
          <NumberInput name="max" label="Spend up to (৳)" value={trip.max} min={0} placeholder="15000" />
          <NumberInput name="days" label="Days" value={trip.days} min={1} max={MAX_DAYS} />
          <NumberInput name="travelers" label="Travelers" value={trip.travelers} min={1} max={MAX_TRAVELERS} />
          <div>
            <label htmlFor="date" className="mb-1 block text-sm font-medium">First day (optional)</label>
            <input id="date" name="date" type="date" defaultValue={trip.startDate ?? ''} className="w-full field" />
          </div>
          <Select name="style" label="Travel style" value={trip.travelStyle} options={Object.entries(travelStyles)} />
        </div>
        <p className="text-sm text-brand-900/75">
          The amount is for the whole trip and everyone together, from {start.name} by bus and back, with rooms and food.
        </p>
        <div className="flex items-center gap-4">
          <button className="btn btn-primary">Get recommendations</button>
          <Link href="/recommendations" scroll={false} className="btn btn-soft">Clear</Link>
        </div>
      </Form>

      {matches === null && (
        <>
          <p role="status" className="mb-4 rounded-xl bg-amber-100 p-3 text-amber-900">
            Personal recommendations are not available right now. Here are popular places instead.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((place) => <DestinationCard key={place.id} place={place} trip={tripTo(place)} />)}
          </ul>
        </>
      )}
      {matches?.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map(({ place, reasons }) => <DestinationCard key={place.id} place={place} trip={tripTo(place)} note={`Matches: ${reasons.join(', ')}`} />)}
        </ul>
      )}
      {matches?.length === 0 && (
        <p>{canRecommend ? `No new places match. Try different choices${withBudget ? ' or a higher amount' : ''}.` : 'Choose at least one interest, category or division to start.'}</p>
      )}
    </>
  )
}
