import Form from 'next/form'
import Link from 'next/link'
import AdminsOnly from '@/components/AdminsOnly'
import { readFilters } from '@/lib/explore'
import { transportStatuses } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { runningDays } from '@/lib/train-search'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Manage trains' }

export default async function AdminTrainsPage({ searchParams }) {
  const user = await requireUser('/admin/trains')
  if (user.role !== 'admin') return <AdminsOnly />

  const { q } = readFilters(await searchParams, ['q'])
  const supabase = await createClient()
  const { data, error } = await supabase.from('trains')
    .select('*, stops:train_stops (position, station:rail_stations (name))')
    .order('number').order('position', { referencedTable: 'train_stops' })
  if (error) throw new Error(`Could not load the trains: ${error.message}`)

  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const trains = data.filter((train) => {
    const text = [train.number, train.name, ...train.stops.map(({ station }) => station.name)].join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  })

  return (
    <>
      <h1 className="page-title">Trains</h1>
      <p className="mb-6 mt-1 text-brand-900/75">Correct a time or off day here when Bangladesh Railway changes its timetable.</p>
      <Form key={q} action="/admin/trains" role="search" className="mb-6 flex flex-wrap items-end gap-3 panel p-4">
        <div className="min-w-0 flex-1">
          <label htmlFor="q" className="mb-1 block text-sm font-medium">Search</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Name, number or station" className="w-full field" />
        </div>
        <button className="btn btn-primary">Search</button>
      </Form>
      <p role="status" className="mb-4 text-sm text-brand-900/75">{trains.length === 1 ? '1 train' : `${trains.length} trains`}</p>
      <ul className="divide-y divide-brand-100 card">
        {trains.map((train) => (
          <li key={train.number} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
            <div className="min-w-0">
              <p className="font-semibold">{train.name} ({train.number}){!train.is_active && <span className="font-normal text-brand-900/75"> (hidden)</span>}</p>
              <p className="text-sm text-brand-900/75">{train.stops[0]?.station.name} to {train.stops.at(-1)?.station.name}. {runningDays(train.off_day)}</p>
              {train.status !== 'on_time' && <p className="text-sm font-medium text-red-800">{transportStatuses[train.status]}</p>}
              {train.needs_check && <p className="text-sm font-medium text-amber-900">Times need checking</p>}
            </div>
            <Link href={`/admin/trains/${train.number}`} aria-label={`Edit ${train.name} ${train.number}`} className="btn btn-primary btn-small">Edit</Link>
          </li>
        ))}
      </ul>
    </>
  )
}
