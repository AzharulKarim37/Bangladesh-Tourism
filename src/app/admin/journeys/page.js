import Form from 'next/form'
import Link from 'next/link'
import { copyRoute, moveStep } from './actions'
import ActionButton from '@/components/ActionButton'
import AdminsOnly from '@/components/AdminsOnly'
import JourneyGuide, { RouteNeeds } from '@/components/admin/JourneyGuide'
import { cityLinkFields, localRouteFields, localStepFields } from '@/components/admin/fields'
import RecordList from '@/components/admin/RecordList'
import RouteLine from '@/components/admin/RouteLine'
import Select from '@/components/Select'
import { districtSlug, isDistrict } from '@/lib/districts'
import { readFilters } from '@/lib/explore'
import { cityModes, className, stepModes, taka } from '@/lib/format'
import { canReach, routeName } from '@/lib/journey'
import { getCityLinks, getLocalRoutes } from '@/lib/journey-data'
import { findStart } from '@/lib/starts'
import { createClient } from '@/lib/supabase/server'
import { getStations, getTrains } from '@/lib/trains'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Journey routes' }

const fare = (row) => (row.fare_bdt === null ? 'no fare yet' : `${taka(row.fare_bdt)}${row.fare_max_bdt ? ` to ${taka(row.fare_max_bdt)}` : ''}`)
const hidden = (row) => (row.is_active ? '' : ' (hidden)')

function Notice({ children }) {
  return <p className="rounded-xl bg-amber-100 p-3 text-amber-900">{children}</p>
}

// One route to the destination: its line of stops, what is missing, its steps and its settings.
function RouteEditor({ route, number, place, reachable }) {
  const { steps } = route
  const last = steps.at(-1)
  const city = findStart(route.town).name
  const by = cityModes[route.arrive_by].toLowerCase()
  const wrongEnd = last && !last.to_name.toLowerCase().includes(place.name.toLowerCase())
  const without = (key) => steps.filter((step) => step[key] === null).map((step) => step.to_name).join(', ')
  const missing = [['Travel time', without('duration_minutes')], ['Fare', without('fare_bdt')]].filter(([, names]) => names)
  return (
    <section id={`route-${route.id}`} className="overflow-hidden rounded-3xl border border-brand-200 bg-surface shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0f6674] px-5 py-4 text-white">
        <div className="min-w-0">
          <h3 className="break-words text-xl font-bold text-white">Route {number}: {routeName(route)}</h3>
          <p>From {city}, for visitors who arrive by {by}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${route.is_active && last ? 'bg-[#d7f5e3] text-[#0b4a2b]' : 'bg-[#ffe3a3] text-[#4a3000]'}`}>
          {!route.is_active ? 'Hidden from visitors' : last ? 'On the website' : 'Needs a step'}
        </span>
      </div>
      <div className="space-y-4 p-5">
        <RouteLine start={route.start_name} steps={steps} />
        {!last && <Notice>Visitors see this route after you add its first step.</Notice>}
        {!reachable && <Notice>No {by} to {city} is saved, so visitors from other towns do not see this route. Change the city or how visitors reach it{route.arrive_by === 'train' ? '' : `, or add the ${by} under “Between cities” below`}.</Notice>}
        {wrongEnd && <Notice>The last step goes to {last.to_name}, not to {place.name}. Open a step and use “Move up” or “Move down” to fix the order, or add the missing step.</Notice>}
        {missing.length > 0 && <Notice>Still missing: {missing.map(([name, names]) => `${name.toLowerCase()} to ${names}`).join('; ')}. Open the step to add it.</Notice>}

        <div>
          <h4 className="font-bold">Steps from {route.start_name} to {place.name}</h4>
          <RecordList
            table="local_steps" id={`steps-${route.id}`} parentId={route.id} center={place} addOpen={!last}
            addLabel={`Add step ${steps.length + 1}`}
            addIntro={<p className="mb-4">This vehicle leaves from <strong>{last?.to_name ?? route.start_name}</strong>, where {last ? `step ${steps.length} ends` : 'the route starts'}.</p>}
            rows={steps.map((step) => ({ ...step, first_time: step.first_time?.slice(0, 5), last_time: step.last_time?.slice(0, 5) }))}
            fields={localStepFields} newValues={{ mode: 'local' }}
            label={(step) => `Step ${steps.findIndex(({ id }) => id === step.id) + 1}, to ${step.to_name}: ${stepModes[step.mode]}, ${fare(step)}`}
            rowActions={(step) => (
              <>
                {step.id !== steps[0].id && <ActionButton action={moveStep.bind(null, route.id, step.id, -1)} label={`Move ${step.to_name} up`}>Move up</ActionButton>}
                {step.id !== last.id && <ActionButton action={moveStep.bind(null, route.id, step.id, 1)} label={`Move ${step.to_name} down`}>Move down</ActionButton>}
              </>
            )}
          />
        </div>
        <div>
          <h4 className="font-bold">Route settings</h4>
          <RecordList
            table="local_routes" id={`settings-${route.id}`} rows={[route]} fields={localRouteFields} center={findStart(route.town)}
            label={() => 'Change the city, starting point, name or visibility, or delete the route'}
            confirmName={() => `Route ${number}: ${routeName(route)}`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton action={copyRoute.bind(null, route.id)}>Copy as a new route</ActionButton>
          <span className="text-sm">Useful when only one step or the starting point is different. The copy starts hidden.</span>
        </div>
      </div>
    </section>
  )
}

export default async function AdminJourneysPage({ searchParams }) {
  const user = await requireUser('/admin/journeys')
  if (user.role !== 'admin') return <AdminsOnly />

  const filters = readFilters(await searchParams, ['place'])
  const supabase = await createClient()
  const [links, { data: places, error }, savedLinks, stations, trains] = await Promise.all([
    getCityLinks({ all: true }),
    supabase.from('destinations').select('id, name, slug, district, latitude, longitude').order('name'),
    getCityLinks(), getStations(), getTrains(),
  ])
  if (error) throw new Error(`Could not load the destinations: ${error.message}`)
  const place = places.find(({ slug }) => slug === filters.place)
  const routes = place ? await getLocalRoutes(place.id, { all: true }) : []
  const town = place && districtSlug(place.district)

  if (!links || !routes) {
    return <><h1 className="mb-4 page-title">Journey routes</h1><p>Run 11_journeys.sql and 12_journey_details.sql in Supabase first.</p></>
  }
  return (
    <div className="max-w-5xl">
      <JourneyGuide />

      <section className="mt-10">
        <h2 className="text-2xl font-bold">1. Choose the destination</h2>
        <Form action="/admin/journeys" scroll={false} className="mt-3 grid items-end gap-4 panel p-5 sm:grid-cols-[1fr_auto]">
          <Select key={place?.slug} name="place" label="Where do visitors want to go?" value={place?.slug ?? ''} anyLabel="Choose a destination" options={places.map(({ slug, name }) => [slug, name])} />
          <button className="btn btn-primary">Show routes</button>
        </Form>
      </section>

      {place && (
        <>
          <section className="mt-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">2. Routes to {place.name}</h2>
              <Link href={`/journey?to=${place.slug}`} className="btn btn-secondary btn-small">See what visitors see</Link>
            </div>
            <p className="mt-1">{routes.length ? 'Visitors see them as Route 1, Route 2 and so on, and can compare them.' : 'There are none yet, so visitors see only a private car. Add the first one below.'}</p>
            <div className="mt-4 space-y-6">
              {routes.map((route, index) => (
                <RouteEditor
                  key={route.id} route={route} number={index + 1} place={place}
                  reachable={canReach(findStart(route.town), route.arrive_by, { links: savedLinks ?? [], stations: stations ?? [], trains: trains ?? [] })}
                />
              ))}
            </div>
          </section>
          <RecordList
            table="local_routes" id="new-route" title={`3. Add ${routes.length ? 'another' : 'a'} route to ${place.name}`} addLabel="Add route" parentId={place.id}
            intro={<p className="mb-3">{routes.length ? 'Add one for every different way, such as another starting point or other vehicles.' : 'Save the starting point first. Then add each vehicle as a step.'}</p>}
            addIntro={<><RouteNeeds />{isDistrict(town) && <p className="mb-4">We already chose <strong>{findStart(town).name}</strong>, the district town of {place.name}. Change it if buses or trains stop in another city.</p>}</>}
            addOpen={!routes.length}
            rows={[]} fields={localRouteFields} center={isDistrict(town) ? findStart(town) : place} newValues={{ is_active: true, town: isDistrict(town) ? town : '' }}
          />
        </>
      )}

      <RecordList
        table="city_links" title="Between cities: buses, flights and launches" addLabel="Add bus, flight, launch or train fare"
        intro={<p className="mb-3">This is part 1. You need it only when the website does not know a connection between two cities. Each one works in both directions. Add one for every bus company or class if their fares differ. Budgets use the class that fits the travel style. Add a train only to set its fare: times come from the timetable. Bus companies are under Buses, and a bus fare you add here is used instead of theirs.</p>}
        rows={links} fields={cityLinkFields} newValues={{ is_active: true }}
        label={(row) => `${findStart(row.town_a).name} and ${findStart(row.town_b).name}: ${cityModes[row.mode]}${row.style ? `, ${className(row.mode, row.style)}` : ''}${row.operator ? ` (${row.operator})` : ''}, ${fare(row)}${hidden(row)}`}
      />
    </div>
  )
}
