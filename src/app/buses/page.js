import Link from 'next/link'
import BusForm from '@/components/BusForm'
import PageHeader from '@/components/PageHeader'
import RoadMap from '@/components/RoadMap'
import TransportTabs from '@/components/TransportTabs'
import { acFare, busHours, companiesOf, fareText, findBuses, nonAcFare } from '@/lib/bus-search'
import { getBuses } from '@/lib/buses'
import { getDestinations } from '@/lib/destinations'
import { readFilters } from '@/lib/explore'
import { formatDate, taka, transportStatuses } from '@/lib/format'
import { getChosenStart } from '@/lib/start-choice'
import { findStart, isStart } from '@/lib/starts'
import { formatDistance } from '@/lib/stays'
import { formatDuration } from '@/lib/train-search'

export const metadata = { title: 'Buses' }

function findTarget(value, destinations) {
  if (value.startsWith('t-') && isStart(value.slice(2))) return findStart(value.slice(2))
  return (value.startsWith('d-') && destinations.find(({ slug }) => `d-${slug}` === value)) || null
}

const count = (number, word, plural = `${word}s`) => `${number} ${number === 1 ? word : plural}`

function Fare({ label, fare }) {
  return (
    <div className="min-w-24 rounded-xl bg-brand-50 px-3 py-2">
      <dt className="text-sm">{label}</dt>
      <dd className="font-bold">{fareText(fare) ?? '–'}</dd>
    </div>
  )
}

function CompanyRow({ service, route, from }) {
  const hours = busHours(service, route, from.slug)
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 p-4">
      <div className="min-w-0 flex-1 basis-64">
        <p className="font-semibold">{service.company}</p>
        <p className="text-sm">
          {!hours ? 'Ask the company for departure times' : hours.last
            ? <>First bus <strong>{hours.first}</strong>, last bus <strong>{hours.last}</strong></>
            : <>Leaves at <strong>{hours.first}</strong></>}
        </p>
        {service.status !== 'on_time' && <p className="text-sm font-medium text-red-800">{transportStatuses[service.status]}{service.status_note && `: ${service.status_note}`}</p>}
        {service.needs_check && <p className="text-sm font-medium text-amber-900">Sources disagree about this fare. Ask the company first.</p>}
        {service.checked_on && <p className="text-sm text-brand-900/75">Checked on {formatDate(service.checked_on)}</p>}
        {service.counters && (
          <details className="mt-1">
            <summary className="cursor-pointer text-sm font-medium text-brand-800">Counters and phone numbers</summary>
            <p className="mt-1 whitespace-pre-line break-words text-sm">{service.counters}</p>
          </details>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <dl className="flex gap-2"><Fare label="Non-AC" fare={nonAcFare(service)} /><Fare label="AC" fare={acFare(service)} /></dl>
        {service.website && <a href={service.website} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-small">Company website</a>}
      </div>
    </li>
  )
}

// Buses that end at the destination itself, from the transport listings.
function DirectList({ options, place }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-2xl font-bold">Straight to {place.name}</h2>
      <ul className="divide-y divide-brand-100 card">
        {options.map((option) => (
          <li key={option.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold">{option.operator}</p>
              <p className="text-sm">
                {[option.departure_time ? `Leaves at ${option.departure_time.slice(0, 5)}` : 'Ask the company for departure times', option.duration_minutes && `about ${formatDuration(option.duration_minutes)}`].filter(Boolean).join(', ')}
              </p>
              {option.status !== 'on_time' && <p className="text-sm font-medium text-red-800">{transportStatuses[option.status]}{option.status_note && `: ${option.status_note}`}</p>}
            </div>
            <p className="font-bold">{taka(option.fare_bdt)}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function RouteCards({ routes, address }) {
  return (
    <section>
      <h2 className="mb-3 text-2xl font-bold">Bus routes</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {routes.filter(({ services }) => services.length).toSorted((a, b) => b.services.length - a.services.length).map((route) => {
          // Shown from Dhaka or Chattogram, where most people start.
          const [a, b] = ['dhaka', 'chattogram'].includes(route.town_b) && route.town_a !== 'dhaka' ? [route.town_b, route.town_a] : [route.town_a, route.town_b]
          const lowest = Math.min(...route.services.flatMap(({ nonac_fare: nonAc, ac_fare: ac }) => [nonAc, ac]).filter((fare) => fare !== null))
          return (
            <li key={route.id} className="card card-link relative p-4">
              <h3 className="font-bold"><Link href={address({ from: a, to: `t-${b}` })} className="after:absolute after:inset-0">{findStart(a).name} to {findStart(b).name}</Link></h3>
              <p className="text-sm">
                {[count(route.services.length, 'company', 'companies'), Number.isFinite(lowest) && `from ${taka(lowest)}`, route.duration_minutes && `about ${formatDuration(route.duration_minutes)}`].filter(Boolean).join(', ')}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default async function BusesPage({ searchParams }) {
  const filters = readFilters(await searchParams, ['from', 'to', 'kind'])
  const [routes, destinations] = await Promise.all([getBuses(), getDestinations()])
  const heading = (
    <>
      <PageHeader title="Buses" intro="Compare bus companies between cities: fares, first and last bus, and how far they take you." />
      <TransportTabs />
    </>
  )
  if (!routes?.length) return <>{heading}<p>The bus list is not available yet.</p></>

  const from = findStart(await getChosenStart(filters.from))
  const target = findTarget(filters.to, destinations)
  const kind = ['ac', 'nonac'].includes(filters.kind) ? filters.kind : ''
  const isPlace = filters.to.startsWith('d-')
  const address = (values) => `/buses?${new URLSearchParams({ from: from.slug, to: filters.to, ...(kind && { kind }), ...values })}`
  const same = target && !isPlace && target.slug === from.slug
  const { direct, change } = target && !same ? findBuses(routes, from, target) : {}
  const straight = target && isPlace
    ? target.transport_options.filter((option) => option.is_active && option.mode === 'bus' && !option.operator.startsWith('Sample ')
      && option.origin.trim().toLowerCase() === from.name.toLowerCase() && (!kind || (option.style ?? 'budget') === (kind === 'ac' ? 'standard' : 'budget')))
    : []
  const companies = direct ? companiesOf(direct.route, kind) : []
  const far = (end) => isPlace || end.slug !== target.slug

  return (
    <>
      {heading}
      <BusForm from={from.slug} to={target ? filters.to : ''} kind={kind} destinations={destinations} />

      {!target && <RouteCards routes={routes} address={address} />}
      {same && <p role="status">Choose two different places.</p>}
      {straight.length > 0 && <DirectList options={straight} place={target} />}

      {direct && (
        <section className="mb-8">
          <h2 className="mb-3 text-2xl font-bold">{from.name} to {direct.end.name}</h2>
          <RoadMap
            key={`${from.slug} ${direct.end.slug}`} url={`/buses/road?from=${from.slug}&to=${direct.end.slug}`} className="h-72 sm:h-96"
            points={[from, direct.end].map((town) => ({ id: town.id, name: town.name, latitude: town.latitude, longitude: town.longitude, label: town.name }))}
          />
          {direct.route.duration_minutes && <p className="mt-2">The bus takes about <strong>{formatDuration(direct.route.duration_minutes)}</strong> without heavy traffic.</p>}
          {far(direct.end) && (
            <p className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-brand-50 p-3">
              <span>The bus ends in {direct.end.name}, {formatDistance(direct.remaining)} from {target.name} in a straight line.</span>
              {isPlace && <Link href={`/journey?${new URLSearchParams({ from: from.slug, to: target.slug })}`} className="btn btn-soft btn-small">See the rest of the way</Link>}
            </p>
          )}
          <p role="status" className="mb-2 mt-5 font-medium">{count(companies.length, 'bus company', 'bus companies')}{kind && ` with ${kind === 'ac' ? 'AC' : 'non-AC'} buses`}</p>
          {companies.length > 0 && (
            <ul className="divide-y divide-brand-100 card">
              {companies.map((service) => <CompanyRow key={service.id} service={service} route={direct.route} from={from} />)}
            </ul>
          )}
        </section>
      )}

      {change && (
        <section className="mb-8 panel p-4">
          <h2 className="text-xl font-bold">{direct ? 'Closer, with one change' : 'No direct bus is listed'}</h2>
          <p className="mt-1">Go from {from.name} to {change.via.name}, then take another bus to {change.end.name}.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={address({ from: from.slug, to: `t-${change.via.slug}` })} className="btn btn-soft">1. {from.name} to {change.via.name}</Link>
            <Link href={address({ from: change.via.slug, to: `t-${change.end.slug}` })} className="btn btn-soft">2. {change.via.name} to {change.end.name}</Link>
          </div>
        </section>
      )}

      {target && !same && !direct && !change && !straight.length && (
        <p role="status" className="flex flex-wrap items-center gap-3">
          No listed bus from {from.name} brings you closer to {target.name}. Try a bigger city nearby.
          {isPlace && <Link href={`/journey?${new URLSearchParams({ from: from.slug, to: target.slug })}`} className="btn btn-soft btn-small">See other ways</Link>}
        </p>
      )}

      <p className="mt-6 text-sm text-brand-900/75">
        Most fares and times come from <a href="https://gojatra.com/" target="_blank" rel="noopener noreferrer" className="underline">Gojatra</a>, updated on 31 August 2026, before bus fares
        rose on 22 September 2026. You may pay more. Our team updates delays by hand. Check seats and buy tickets at the counter or
        at <a href="https://www.shohoz.com/bus-tickets" target="_blank" rel="noopener noreferrer" className="underline">Shohoz</a>.
      </p>
    </>
  )
}
