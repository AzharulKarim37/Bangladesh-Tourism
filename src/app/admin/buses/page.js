import Form from 'next/form'
import Link from 'next/link'
import AdminsOnly from '@/components/AdminsOnly'
import { busRouteFields, busServiceFields } from '@/components/admin/fields'
import RecordList from '@/components/admin/RecordList'
import Select from '@/components/Select'
import { acFare, fareText, nonAcFare } from '@/lib/bus-search'
import { getBuses } from '@/lib/buses'
import { readFilters } from '@/lib/explore'
import { transportStatuses } from '@/lib/format'
import { findStart } from '@/lib/starts'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Buses' }

const hidden = (row) => (row.is_active ? '' : ' (hidden)')
const routeName = (route) => `${findStart(route.town_a).name} and ${findStart(route.town_b).name}`
const short = (time) => time?.slice(0, 5)

function serviceLabel(service) {
  const fares = [['Non-AC', nonAcFare(service)], ['AC', acFare(service)]].filter(([, fare]) => fare).map(([label, fare]) => `${label} ${fareText(fare)}`)
  return `${service.company}: ${fares.join(', ') || 'no fare yet'}${service.status === 'on_time' ? '' : `, ${transportStatuses[service.status].toLowerCase()}`}${hidden(service)}`
}

export default async function AdminBusesPage({ searchParams }) {
  const user = await requireUser('/admin/buses')
  if (user.role !== 'admin') return <AdminsOnly />

  const filters = readFilters(await searchParams, ['route'])
  const routes = await getBuses(true)
  if (!routes) return <><h1 className="mb-4 page-title">Buses</h1><p>Run 20_buses.sql in Supabase first.</p></>
  const sorted = routes.toSorted((a, b) => routeName(a).localeCompare(routeName(b)))
  const route = routes.find(({ id }) => String(id) === filters.route)
  const [a, b] = route ? [findStart(route.town_a).name, findStart(route.town_b).name] : []

  return (
    <div className="max-w-3xl">
      <h1 className="page-title">Buses</h1>
      <p className="mt-2">Visitors compare these companies on the Buses page. The journey planner and budgets use their usual fares too.</p>
      <Form action="/admin/buses" scroll={false} className="mt-6 grid items-end gap-4 panel p-4 sm:grid-cols-[1fr_auto]">
        <Select
          key={route?.id} name="route" label="Route" value={route ? String(route.id) : ''} anyLabel="Choose a route"
          options={sorted.map((item) => [item.id, `${routeName(item)}, ${item.services.length} ${item.services.length === 1 ? 'company' : 'companies'}${hidden(item)}`])}
        />
        <button className="btn btn-primary">Show companies</button>
      </Form>

      {route && (
        <>
          <p className="mt-4"><Link href={`/buses?from=${route.town_a}&to=t-${route.town_b}`} className="btn btn-soft btn-small">See what visitors see</Link></p>
          <RecordList
            table="bus_services" title={routeName(route)} addLabel="Add bus company" parentId={route.id} newValues={{ is_active: true, status: 'on_time' }}
            rows={route.services.map((service) => ({
              ...service, first_a: short(service.first_a), last_a: short(service.last_a), first_b: short(service.first_b), last_b: short(service.last_b),
            }))}
            fields={busServiceFields(a, b)} label={serviceLabel}
          />
        </>
      )}
      <RecordList
        table="bus_routes" title="Routes" addLabel="Add route" newValues={{ is_active: true }} rows={sorted} fields={busRouteFields}
        intro={<p className="mb-3">Each route works in both directions. Deleting a route also deletes its companies.</p>}
        label={(row) => `${routeName(row)}${hidden(row)}`}
      />
    </div>
  )
}
