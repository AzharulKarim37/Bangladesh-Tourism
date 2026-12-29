import Form from 'next/form'
import Icon from './Icon'
import NumberInput from './NumberInput'
import Select from './Select'
import { divisions, styleHint, travelStyles } from '@/lib/format'
import { startOptions } from '@/lib/starts'
import { MAX_DAYS, MAX_TRAVELERS, searchModes } from '@/lib/trip-options'

const sortOptions = [['popular', 'Most saved'], ['rating', 'Highest rated'], ['cost', 'Lowest cost']]

// trip: from readTripSearch(), and start: the town where the trip begins.
export default function FilterForm({ filters, trip, start, categories, interests }) {
  const moreInUse = Boolean(filters.division || filters.interest || filters.sort || trip.min || trip.startDate)
  return (
    // The key rebuilds the form when the URL changes, for example after "Clear".
    <Form
      key={JSON.stringify([filters, trip, start.slug])}
      action="/"
      scroll={false}
      role="search"
      className="card relative -mt-24 mb-10 p-4 shadow-lift sm:-mt-14 sm:p-5"
    >
      <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[2fr_1.3fr_0.7fr_1fr_auto]">
        <div className="col-span-2 lg:col-span-1">
          <label htmlFor="q" className="mb-1 block text-sm font-medium">Where to?</label>
          <input id="q" name="q" type="search" defaultValue={filters.q} placeholder="Place, district or activity" className="w-full field" />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <Select name="category" label="Kind of place" anyLabel="All categories" value={filters.category} options={categories} />
        </div>
        <NumberInput name="days" label="Days" value={trip.active ? trip.days : null} min={1} max={MAX_DAYS} placeholder={String(trip.days)} />
        <NumberInput name="max" label="Budget up to (৳)" value={trip.max} min={0} placeholder="15000" />
        <button className="btn btn-primary col-span-2 min-h-12 px-7 lg:col-span-1"><Icon name="search" />Search</button>
      </div>

      <details open={moreInUse} className="group mt-3">
        <summary className="btn btn-soft btn-small list-none [&::-webkit-details-marker]:hidden">
          <Icon name="filter" className="size-4" />More filters
          <Icon name="down" className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-brand-100 pt-4 min-[400px]:grid-cols-2 lg:grid-cols-3">
          <Select name="division" label="Division" anyLabel="All divisions" value={filters.division} options={Object.entries(divisions)} />
          <Select name="interest" label="Interest" anyLabel="Any interest" value={filters.interest} options={interests} />
          <Select name="sort" label="Sort by" anyLabel="Name" value={filters.sort} options={sortOptions} />
        </div>
        <fieldset className="mt-5">
          <legend className="font-semibold">Your trip</legend>
          <p className="mb-3 text-sm text-brand-900/75">
            The budget is for everyone together: fares there and back, rooms, food, local travel and entry fees.
          </p>
          <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 lg:grid-cols-3">
            <Select name="from" label="Starting from" value={start.slug} options={startOptions} />
            <NumberInput name="travelers" label="Travelers" value={trip.travelers} min={1} max={MAX_TRAVELERS} />
            <div>
              <label htmlFor="date" className="mb-1 block text-sm font-medium">First day (optional)</label>
              <input id="date" name="date" type="date" defaultValue={trip.startDate ?? ''} className="w-full field" />
            </div>
            <Select name="by" label="Travel by" value={trip.transportMode} options={searchModes} />
            <Select name="style" label="Travel style" value={trip.travelStyle} options={Object.entries(travelStyles)} />
            <NumberInput name="min" label="Budget from (৳)" value={trip.min} min={0} placeholder="5000" />
          </div>
          <p className="mt-3 text-sm text-brand-900/75">{styleHint} With a first day, rooms get their season and weekend prices.</p>
        </fieldset>
      </details>
    </Form>
  )
}
