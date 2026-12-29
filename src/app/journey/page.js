import Form from 'next/form'
import Link from 'next/link'
import { Suspense } from 'react'
import Icon from '@/components/Icon'
import JourneyMap from '@/components/JourneyMap'
import PageHeader from '@/components/PageHeader'
import TransportTabs from '@/components/TransportTabs'
import Select from '@/components/Select'
import { today } from '@/lib/booking-rules'
import { getDestinations } from '@/lib/destinations'
import { districtSlug, isDistrict } from '@/lib/districts'
import { readFilters } from '@/lib/explore'
import { formatDay, stepModes, taka } from '@/lib/format'
import { planJourneys, sortings } from '@/lib/journey'
import { getCityLinks, getLocalRoutes } from '@/lib/journey-data'
import { getRoadLine } from '@/lib/roads'
import { addDays } from '@/lib/seasons'
import { getChosenStart } from '@/lib/start-choice'
import { findStart, startOptions } from '@/lib/starts'
import { formatDuration, formatMinutes } from '@/lib/train-search'
import { getStations, getTrains } from '@/lib/trains'
import { MAX_TRAVELERS } from '@/lib/trip-options'

export const metadata = { title: 'Journey planner' }

const DAY = 24 * 60
const DEFAULT_TIME = '06:00'

function readDate(value) {
  const first = today()
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && value >= first ? value : first
}

function readTravelers(value) {
  const count = Number(value)
  return Number.isInteger(count) && count >= 1 && count <= MAX_TRAVELERS ? count : 1
}

const readTime = (value) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : DEFAULT_TIME)
const range = (low, high) => (high > low ? `${taka(low)}–${taka(high).slice(1)}` : taka(low))

// For example "07:50" or "02:10 (next day)".
function clock(minutes) {
  const days = Math.floor(minutes / DAY)
  return `${formatMinutes(minutes)}${days === 1 ? ' (next day)' : days > 1 ? ` (${days} days later)` : ''}`
}

function priceText({ total, highest, complete, estimated }) {
  if (total === 0 && !complete) return 'Fares not added yet'
  return `${estimated ? 'About ' : ''}${range(total, highest)}${complete ? '' : ' + missing fares'}`
}

function fareText({ fare_bdt: fare, fare_max_bdt: highest, seats, estimated }) {
  if (fare == null) return 'Fare not added yet'
  if (fare === 0 && !highest) return 'Free'
  return `${estimated ? 'About ' : ''}${range(fare, highest ?? fare)} ${seats ? `for the whole vehicle, up to ${seats} ${seats === 1 ? 'person' : 'people'}` : 'per person'}`
}

function warningText(step) {
  if (step.warning === 'late-train') return `The last train that day leaves at ${formatMinutes(step.leaves)}, before the time you chose. Start earlier to catch it.`
  if (step.warning === 'next-day') return `Nothing more leaves that day. The next one is at ${clock(step.leaves)}, so plan a night's stay or start earlier.`
  if (step.warning === 'closed' && step.assumed_hours) return `You would get to ${step.from} at night, and we do not know the bus times. This plan waits until ${clock(step.leaves)}. Ask the bus company, start at another time or plan a night's stay.`
  if (step.warning === 'closed') return `Vehicles usually run from ${step.first_time.slice(0, 5)} to ${step.last_time.slice(0, 5)}. You would wait until ${clock(step.leaves)}, so start at another time or plan a night's stay.`
  return null
}

function Step({ step, address, first }) {
  const warning = warningText(step)
  // Another train after a change does not change when the journey starts.
  const others = first ? step.trains?.filter((ride) => ride !== step.ride) ?? [] : []
  return (
    <li className="relative border-l-4 border-[#0f6674] pb-7 pl-8">
      <span aria-hidden="true" className="absolute -left-[1.375rem] top-0 flex size-10 items-center justify-center rounded-full bg-[#0f6674] text-white"><Icon name={step.mode} /></span>
      {step.leaves !== null && <p className="font-bold text-bloom-600">{clock(step.leaves)}{step.wait > 0 && !warning && !first && <span className="text-sm font-normal text-brand-900/75">, after waiting up to {formatDuration(step.wait)}</span>}</p>}
      <p className="text-lg font-bold">{upperFirst(step.from)} <span aria-hidden="true">→</span><span className="sr-only">to</span> {upperFirst(step.to)}</p>
      <p>
        {step.ride ? step.ride.train.name : stepModes[step.mode]}{step.operator && ` (${step.operator})`}: <strong>{fareText(step)}</strong>
      </p>
      <p className="text-sm text-brand-900/75">
        {upperFirst([
          step.duration_minutes && `${step.ride ? '' : 'About '}${formatDuration(step.duration_minutes)}`,
          step.km && `about ${step.km} km`,
          step.every_minutes && `every ${step.every_minutes} minutes`,
          step.first_time && step.last_time && !step.assumed_hours && `runs ${step.first_time.slice(0, 5)} to ${step.last_time.slice(0, 5)}`,
          !step.duration_minutes && 'travel time not added yet',
        ].filter(Boolean).join(', '))}
      </p>
      {step.note && <p className="mt-1 text-sm">{step.note}</p>}
      {step.busSearch && <Link href={`/buses?${step.busSearch}`} className="btn btn-soft btn-small mt-2">Compare bus companies</Link>}
      {step.ride?.train.needs_check && <p className="mt-1 text-sm font-medium text-amber-900">Sources disagree about this train. Confirm its time and day first.</p>}
      {warning && <p className="mt-2 rounded-lg bg-amber-100 p-2.5 text-sm text-amber-900">{warning}</p>}
      {step.ride && (
        <div className="mt-2 flex flex-wrap gap-2">
          {others.map(({ train, leaves }) => (
            <Link key={train.number} href={address({ time: formatMinutes(leaves) })} scroll={false} className="btn btn-soft btn-small">Take {formatMinutes(leaves)} {train.name}</Link>
          ))}
          <Link href={`/trains?from=${step.stations.from}&to=s-${step.stations.to}&date=${addDays(address.date, step.ride.day ?? 0)}&train=${step.ride.train.number}`} className="btn btn-soft btn-small">Train details</Link>
        </div>
      )}
    </li>
  )
}

const upperFirst = (text) => text.charAt(0).toUpperCase() + text.slice(1)

const titleOf = ({ kind, name: given }) => {
  const name = given.replace(/^via /i, 'via ')
  return kind === 'local' ? name : `${stepModes[kind]}${/^(via|all|\()/i.test(name) ? '' : ', then'} ${name}`
}

function Option({ journey, number, href, selected }) {
  return (
    <li className={`relative w-72 shrink-0 snap-start rounded-2xl border-2 p-4 transition-[border-color,box-shadow] lg:w-auto ${selected ? 'border-[#0f6674] bg-[#0f6674] text-white shadow-lift' : 'border-brand-200 bg-surface hover:border-brand-600 hover:shadow-card'}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className={`min-w-0 text-lg font-bold ${selected ? 'text-white' : ''}`}>
          <Link href={href} scroll={false} aria-current={selected ? 'true' : undefined} className="after:absolute after:inset-0">
            Route {number}
            <span className="block text-sm font-semibold">{titleOf(journey)}</span>
          </Link>
        </h3>
        <p className={`flex shrink-0 gap-1.5 pt-1 ${selected ? 'text-[#ffd066]' : 'text-brand-800'}`}>{journey.steps.map((step, index) => <Icon key={index} name={step.mode} />)}</p>
      </div>
      <p className="mt-2 text-2xl font-bold">{priceText(journey)}</p>
      <p className="text-sm">
        {journey.minutes === null
          ? 'Travel time not complete'
          : `${formatMinutes(journey.leaves)} to ${clock(journey.arrives)}, ${formatDuration(journey.minutes)}`}
        {`, ${journey.steps.length === 1 ? 'no changes' : `${journey.steps.length - 1} ${journey.steps.length === 2 ? 'change' : 'changes'}`}`}
      </p>
      {journey.badges.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-2">
          {journey.badges.map((badge) => <span key={badge} className="rounded-full bg-sun-400 px-3 py-0.5 text-sm font-semibold text-ink">{badge}</span>)}
        </p>
      )}
    </li>
  )
}

function Details({ journey, number, start, place, travelers, address }) {
  const { steps, total, highest, estimated, complete, note, arrives, minutes } = journey
  return (
    <section aria-label={`Route ${number}`} className="min-w-0 rounded-2xl border-2 border-brand-200 bg-surface p-4 sm:p-6">
      <h2 className="text-2xl font-bold sm:text-3xl">Route {number}: {titleOf(journey)}</h2>
      <dl className="my-4 grid gap-3 sm:grid-cols-3">
        {[
          ['money', travelers > 1 ? `One way, ${travelers} people` : 'One way', priceText(journey)],
          ['route', 'There and back', total > 0 ? `${estimated ? 'About ' : ''}${range(total * 2, highest * 2)}${complete ? '' : ' +'}` : 'Not known yet'],
          ['clock', 'Travel time', minutes === null ? 'Not complete' : formatDuration(minutes)],
        ].map(([icon, label, value]) => (
          <div key={label} className="flex items-center gap-3 rounded-xl bg-[#083a45] p-3.5 text-white">
            <Icon name={icon} className="size-6 text-[#ffb627]" />
            <div><dt className="text-sm">{label}</dt><dd className="text-lg font-bold">{value}</dd></div>
          </div>
        ))}
      </dl>
      {travelers > 1 && total > 0 && <p className="mb-4 text-sm">About {taka(Math.ceil(highest / travelers))} per person, one way{highest > total && ', at most'}.</p>}

      <Suspense key={`${journey.id} ${start.slug}`} fallback={<p role="status" className="mb-4">Loading the map…</p>}>
        <JourneyMap journey={journey} start={start} place={place} />
      </Suspense>

      <h3 className="mb-5 mt-8 text-xl font-bold">Step by step</h3>
      <ol className="ml-[1.125rem]">
        {steps.map((step, index) => <Step key={index} first={index === 0} step={step} address={address} />)}
        <li className="relative pl-9">
          <span aria-hidden="true" className="absolute -left-[1.125rem] top-0 flex size-10 items-center justify-center rounded-full bg-sun-400 text-ink"><Icon name="flag" /></span>
          <p className="pt-1.5 text-lg font-bold">{arrives === null ? `Arrive at ${steps.at(-1).to}` : `${clock(arrives)}: arrive at ${steps.at(-1).to}`}</p>
        </li>
      </ol>
      {note && <p className="mt-5 rounded-lg bg-brand-50 p-3 text-sm">{note}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={`/trips/new?place=${place.slug}`} className="btn btn-primary">Plan a trip here</Link>
        <Link href={`/destinations/${place.slug}#stays`} className="btn btn-secondary">Hotels near {place.name}</Link>
      </div>
    </section>
  )
}

export default async function JourneyPage({ searchParams }) {
  const filters = readFilters(await searchParams, ['from', 'to', 'date', 'time', 'travelers', 'sort', 'route'])
  const destinations = await getDestinations()
  const place = destinations.find(({ slug }) => slug === filters.to)
  const start = findStart(await getChosenStart(filters.from))
  const date = readDate(filters.date)
  const time = readTime(filters.time)
  const travelers = readTravelers(filters.travelers)
  const sort = Object.hasOwn(sortings, filters.sort) ? filters.sort : 'price'

  let plan = null
  if (place) {
    const homeTown = districtSlug(place.district)
    const [links, routes, trains, stations, road] = await Promise.all([
      getCityLinks(), getLocalRoutes(place.id), getTrains(), getStations(), getRoadLine([start, place]),
    ])
    plan = planJourneys({
      start, place, homeTown: isDistrict(homeTown) ? homeTown : start.slug,
      links: links ?? [], routes: routes ?? [], trains, stations, date, travelers, sort, carKm: road?.km,
      time: Number(time.slice(0, 2)) * 60 + Number(time.slice(3)),
    })
  }
  const journeys = plan?.journeys ?? []
  const selected = journeys.find(({ id }) => id === filters.route) ?? journeys[0]
  const address = (values) => `/journey?${new URLSearchParams({ from: start.slug, to: filters.to, date, time, travelers, sort, route: selected?.id ?? '', ...values })}`
  address.date = date

  return (
    <>
      <PageHeader title="Journey planner" intro="Compare every route, with times, fares and each change on the way." />
      <TransportTabs />
      <Form key={`${start.slug} ${filters.to} ${date} ${time} ${travelers} ${sort}`} action="/journey" scroll={false} role="search" className="mb-8 grid items-end gap-4 rounded-2xl bg-[#0f6674] p-5 text-white shadow-card sm:grid-cols-2 lg:grid-cols-4 [&_.field]:text-brand-900">
        <Select name="from" label="From" value={start.slug} options={startOptions} />
        <Select name="to" label="To" value={place ? place.slug : ''} anyLabel="Choose a destination" options={destinations.map(({ slug, name }) => [slug, name])} />
        <div>
          <label htmlFor="date" className="mb-1 block text-sm font-medium">Travel date</label>
          <input id="date" name="date" type="date" min={today()} defaultValue={date} className="w-full field" />
        </div>
        <div>
          <label htmlFor="time" className="mb-1 block text-sm font-medium">Leave after</label>
          <input id="time" name="time" type="time" defaultValue={time} className="w-full field" />
        </div>
        <div>
          <label htmlFor="travelers" className="mb-1 block text-sm font-medium">Travelers</label>
          <input id="travelers" name="travelers" type="number" min="1" max={MAX_TRAVELERS} defaultValue={travelers} className="w-full field" />
        </div>
        <Select name="sort" label="Show first" value={sort} options={Object.entries(sortings)} />
        <button className="btn btn-primary lg:col-span-2"><Icon name="search" />Find routes</button>
      </Form>

      {!plan ? <p>Choose where you want to go to see your routes.</p> : (
        <>
          <p role="status" className="mb-4 text-xl font-bold">
            {journeys.length} {journeys.length === 1 ? 'route' : 'routes'} from {start.name} to {place.name} on {formatDay(date)}
          </p>
          {plan.noTrainThatDay && <p className="mb-4 rounded-xl bg-amber-100 p-3 text-amber-900">No direct train runs on this day. Try another date to see trains.</p>}
          {journeys.length > 1 && <p className="mb-3 lg:hidden">Swipe to compare the routes, then tap one.</p>}
          <div className="grid items-start gap-6 lg:grid-cols-[21rem_minmax(0,1fr)]">
            <ul aria-label="Routes" className="flex min-w-0 snap-x gap-3 overflow-x-auto pb-3 lg:grid lg:overflow-visible lg:pb-0">
              {journeys.map((journey, index) => (
                <Option key={journey.id} journey={journey} number={index + 1} selected={journey === selected} href={address({ route: journey.id })} />
              ))}
            </ul>
            <Details journey={selected} number={journeys.indexOf(selected) + 1} start={start} place={place} travelers={travelers} address={address} />
          </div>
          <p className="mt-4 text-sm text-brand-900/75">Times and fares can change. Amounts marked “about” and all car times are rough estimates. Agree on the fare before you get in.</p>
        </>
      )}
    </>
  )
}
