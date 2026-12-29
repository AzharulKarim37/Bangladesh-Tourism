import Link from 'next/link'
import { Suspense } from 'react'
import PageHeader from '@/components/PageHeader'
import TransportTabs from '@/components/TransportTabs'
import TrainForm from '@/components/TrainForm'
import TrainJourney from '@/components/TrainJourney'
import { today } from '@/lib/booking-rules'
import { getDestinations } from '@/lib/destinations'
import { readFilters } from '@/lib/explore'
import { formatDay, transportStatuses } from '@/lib/format'
import { getChosenStart } from '@/lib/start-choice'
import { findStart } from '@/lib/starts'
import { formatDistance } from '@/lib/stays'
import { formatDuration, formatMinutes, runningDays, searchTrains, stationNear } from '@/lib/train-search'
import { getStations, getTrains } from '@/lib/trains'

export const metadata = { title: 'Trains' }

const popular = [['Dhaka', 'Sylhet'], ['Dhaka', "Cox's Bazar"], ['Dhaka', 'Chattogram'], ['Dhaka', 'Rajshahi'], ['Dhaka', 'Khulna'], ['Sylhet', 'Chattogram']]

function readDate(value) {
  const first = today()
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && value >= first ? value : first
}

function findTarget(value, stations, destinations) {
  const station = value.startsWith('s-') && stations.find(({ id }) => `s-${id}` === value)
  if (station) return { ...station, stationId: station.id, value }
  const place = value.startsWith('d-') && destinations.find(({ slug }) => `d-${slug}` === value)
  return place ? { name: place.name, slug: place.slug, latitude: place.latitude, longitude: place.longitude, value } : null
}

function TrainRow({ result, date, href, selected }) {
  const { train, stops, start, end, leaves, arrives, minutes, nextDay, remaining, runs } = result
  return (
    <li className={`p-4 ${selected ? 'bg-brand-50' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p className="font-semibold">{train.name} <span className="font-normal text-brand-900/75">({train.number})</span></p>
          <p className="text-lg font-semibold">
            {formatMinutes(leaves)} <span aria-hidden="true">→</span><span className="sr-only">to</span> {formatMinutes(arrives)}
            {nextDay > 0 && <span className="text-sm font-normal"> next day</span>}
          </p>
          <p className="text-sm">{stops[start].station.name} to {stops[end].station.name}, {formatDuration(minutes)}</p>
          <p className="text-sm text-brand-900/75">
            {runningDays(train.off_day)}
            {remaining > 0.3 && `. The last station is ${formatDistance(remaining)} from there in a straight line`}
          </p>
          {!runs && train.status !== 'cancelled' && <p className="text-sm font-medium text-red-800">Does not run on {formatDay(date)}</p>}
          {train.status !== 'on_time' && <p className="text-sm font-medium text-red-800">{transportStatuses[train.status]}{train.status_note && `: ${train.status_note}`}</p>}
          {train.needs_check && <p className="text-sm font-medium text-amber-900">Sources disagree about this train. Confirm its time and day first.</p>}
        </div>
        <Link href={href} scroll={false} aria-current={selected ? 'true' : undefined} aria-label={`Show ${train.name} on the map`} className="btn btn-soft btn-small">
          {selected ? 'On the map' : 'Show on the map'}
        </Link>
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-sm font-medium text-brand-800">All stops</summary>
        <ol className="mt-2 max-w-md text-sm">
          {stops.map((stop, index) => (
            <li key={stop.position} className={`flex justify-between gap-4 border-b border-brand-100 py-1 ${index >= start && index <= end ? 'font-medium' : 'text-brand-900/75'}`}>
              <span>{stop.station.name}</span>
              <span>{[...new Set([stop.arrives, stop.leaves].filter((time) => time !== null))].map(formatMinutes).join(' – ')}</span>
            </li>
          ))}
        </ol>
      </details>
    </li>
  )
}

export default async function TrainsPage({ searchParams }) {
  const filters = readFilters(await searchParams, ['from', 'to', 'date', 'train'])
  const [stations, trains, destinations] = await Promise.all([getStations(), getTrains(), getDestinations()])
  const heading = (
    <>
      <PageHeader title="Trains" intro="See which trains run on your day, how far they take you, and how to go on from there." />
      <TransportTabs />
    </>
  )
  if (!stations.length) return <>{heading}<p>The train timetable is not available yet.</p></>

  const from = stations.find(({ id }) => String(id) === filters.from)
    ?? stationNear(findStart(await getChosenStart()), stations, trains)
  const target = findTarget(filters.to, stations, destinations)
  const date = readDate(filters.date)
  const results = target ? searchTrains(trains, from, target, date) : []
  const selected = results.find(({ train }) => train.number === filters.train) ?? results[0]
  const address = (values) => `/trains?${new URLSearchParams({ from: from.id, to: filters.to, date, ...values })}`
  const running = results.filter(({ runs }) => runs).length
  const station = (name) => stations.find((item) => item.name === name)

  return (
    <>
      {heading}
      <TrainForm from={String(from.id)} to={target ? filters.to : ''} date={date} minDate={today()} stations={stations} destinations={destinations} />

      {!target && (
        <section>
          <h2 className="mb-3 text-2xl font-bold">Popular routes</h2>
          <ul className="flex flex-wrap gap-2">
            {popular.filter((names) => names.every(station)).map(([a, b]) => (
              <li key={a + b}><Link href={address({ from: station(a).id, to: `s-${station(b).id}` })} className="btn btn-soft">{a} to {b}</Link></li>
            ))}
          </ul>
        </section>
      )}

      {target && !results.length && (
        <p role="status">
          No direct intercity train from {from.name} brings you closer to {target.name}. Try a bigger station nearby, or see{' '}
          <Link href={`/transport?${new URLSearchParams({ q: target.name })}`} className="btn btn-soft btn-small">other transport</Link>
        </p>
      )}

      {selected && (
        <>
          <Suspense key={`${from.id} ${filters.to} ${selected.train.number}`} fallback={<p role="status" className="mb-6">Loading the route…</p>}>
            <TrainJourney result={selected} target={target} trains={trains} date={date} />
          </Suspense>
          <p role="status" className="mb-2 font-medium">
            {running} {running === 1 ? 'train runs' : 'trains run'} on {formatDay(date)}
          </p>
          <ul className="divide-y divide-brand-100 overflow-hidden card">
            {results.map((result) => (
              <TrainRow key={result.train.number} result={result} date={date} selected={result === selected} href={address({ train: result.train.number })} />
            ))}
          </ul>
        </>
      )}

      <p className="mt-6 text-sm text-brand-900/75">
        Intercity trains only. Times come from the Bangladesh Railway timetable, collected in December 2026, and can change. Check the time and fare, and buy tickets, at{' '}
        <a href="https://eticket.railway.gov.bd/" target="_blank" rel="noopener noreferrer" className="underline">eticket.railway.gov.bd</a>.
      </p>
    </>
  )
}
