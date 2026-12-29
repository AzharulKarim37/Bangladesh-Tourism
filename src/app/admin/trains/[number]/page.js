import Link from 'next/link'
import { notFound } from 'next/navigation'
import { saveTimes, saveTrain } from '../actions'
import AdminsOnly from '@/components/AdminsOnly'
import DataForm from '@/components/DataForm'
import { transportStatuses } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { weekdays } from '@/lib/train-search'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Edit train' }

const trainFields = [
  { name: 'name', label: 'Name' },
  { name: 'off_day', label: 'Weekly off day', type: 'select', options: [['none', 'Runs every day'], ...weekdays.map((name, day) => [String(day), name])] },
  { name: 'status', label: 'Status', type: 'select', options: Object.entries(transportStatuses) },
  { name: 'status_note', label: 'Status note (optional)' },
  { name: 'is_active', label: 'Show on the website', type: 'checkbox' },
  { name: 'needs_check', label: 'Ask visitors to confirm the time', type: 'checkbox' },
]

export default async function EditTrainPage({ params }) {
  const { number } = await params
  if (!/^\d{1,5}$/.test(number)) notFound()
  const user = await requireUser(`/admin/trains/${number}`)
  if (user.role !== 'admin') return <AdminsOnly />

  const supabase = await createClient()
  const { data: train, error } = await supabase.from('trains')
    .select('*, stops:train_stops (position, arrival, departure, station:rail_stations (name))')
    .eq('number', number).order('position', { referencedTable: 'train_stops' }).maybeSingle()
  if (error) throw new Error(`Could not load the train: ${error.message}`)
  if (!train) notFound()

  const timeFields = train.stops.flatMap(({ position, station }) => [
    { name: `arrival-${position}`, label: `${station.name}: arrives`, type: 'time' },
    { name: `departure-${position}`, label: `${station.name}: leaves`, type: 'time' },
  ])
  const times = Object.fromEntries(train.stops.flatMap(({ position, arrival, departure }) => [
    [`arrival-${position}`, arrival?.slice(0, 5)], [`departure-${position}`, departure?.slice(0, 5)],
  ]))

  return (
    <div className="max-w-3xl">
      <Link href="/admin/trains" className="btn btn-soft btn-small"><span aria-hidden="true">←</span> All trains</Link>
      <h1 className="mb-6 mt-3 page-title">{train.name} ({train.number})</h1>
      <DataForm action={saveTrain.bind(null, train.number)} fields={trainFields} values={{ ...train, off_day: train.off_day === null ? 'none' : String(train.off_day) }} idPrefix="train" />
      <h2 className="mb-3 mt-10 text-2xl font-bold">Times</h2>
      <DataForm action={saveTimes.bind(null, train.number)} fields={timeFields} values={times} idPrefix="times" submitLabel="Save times" />
    </div>
  )
}
