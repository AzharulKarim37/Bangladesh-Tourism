import Form from 'next/form'
import Link from 'next/link'
import BudgetSummary from '@/components/BudgetSummary'
import NumberInput from '@/components/NumberInput'
import PageHeader from '@/components/PageHeader'
import Select from '@/components/Select'
import { estimateBudget } from '@/lib/budget'
import { getDestinations } from '@/lib/destinations'
import { readNumber } from '@/lib/explore'
import { accommodationTypes, styleHint, transportModes, travelStyles } from '@/lib/format'
import { getRoadDistances } from '@/lib/roads'
import { readDay } from '@/lib/seasons'
import { getChosenStart } from '@/lib/start-choice'
import { findStart, startOptions } from '@/lib/starts'
import { getFares } from '@/lib/trip-costs'
import { MAX_DAYS, MAX_TRAVELERS, defaultTrip } from '@/lib/trip-options'

export const metadata = { title: 'Budget estimator' }

const readChoice = (value, options, fallback) => (Object.hasOwn(options, value) ? value : fallback)

export default async function BudgetPage({ searchParams }) {
  const params = await searchParams
  const destinations = await getDestinations()
  const place = destinations.find((destination) => destination.slug === params.place)
  const days = readNumber(params.days, defaultTrip.days, MAX_DAYS)
  const travelers = readNumber(params.travelers, defaultTrip.travelers, MAX_TRAVELERS)
  const transportMode = readChoice(params.transport, transportModes, defaultTrip.transport_mode)
  const accommodationType = readChoice(params.stay, accommodationTypes, defaultTrip.accommodation_type)
  const travelStyle = readChoice(params.style, travelStyles, defaultTrip.travel_style)
  const startDate = readDay(params.date)
  const start = findStart(await getChosenStart(params.from))
  const input = { start, days, travelers, transportMode, accommodationType, travelStyle, startDate }
  const budget = place && estimateBudget({ ...input, stops: [{ day: 1, place }], roadKm: await getRoadDistances([start, place]), fares: await getFares() })

  return (
    <>
      <PageHeader title="Budget estimator" intro="See what a trip to one place would cost, and which prices are real or estimated." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Form action="/budget" scroll={false} className="grid gap-4 card p-4 sm:grid-cols-2">
          <Select name="from" label="Starting from" value={start.slug} options={startOptions} />
          <Select name="place" label="Destination" value={place?.slug} options={destinations.map(({ slug, name }) => [slug, name])} />
          <NumberInput name="days" label="Days" value={days} required min={1} max={MAX_DAYS} />
          <NumberInput name="travelers" label="Travelers" value={travelers} required min={1} max={MAX_TRAVELERS} />
          <Select name="transport" label="Transport" value={transportMode} options={Object.entries(transportModes)} />
          <Select name="stay" label="Accommodation" value={accommodationType} options={Object.entries(accommodationTypes)} />
          <div>
            <label htmlFor="date" className="mb-1 block text-sm font-medium">First day (optional)</label>
            <input id="date" name="date" type="date" defaultValue={startDate ?? ''} className="w-full field" />
          </div>
          <div>
            <Select name="style" label="Travel style" value={travelStyle} options={Object.entries(travelStyles)} />
          </div>
          <p className="-mt-2 text-sm text-brand-900/75 sm:col-span-2">{styleHint}</p>
          <button className="btn btn-primary justify-self-start">Estimate</button>
        </Form>
        {budget ? (
          <div aria-live="polite">
            <h2 className="mb-3 text-2xl font-bold">{place.name}</h2>
            <BudgetSummary budget={budget} {...input} />
            <Link href={`/trips/new?place=${place.slug}&from=${start.slug}`} className="btn btn-soft btn-small mt-4">Plan this trip day by day</Link>
          </div>
        ) : <p>Choose a destination and select Estimate.</p>}
      </div>
    </>
  )
}
