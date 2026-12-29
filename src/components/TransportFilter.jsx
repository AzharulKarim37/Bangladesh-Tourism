import Form from 'next/form'
import Link from 'next/link'
import Select from './Select'
import { transportModes, transportStatuses } from '@/lib/format'

export default function TransportFilter({ path, filters }) {
  return (
    // The key rebuilds the form when the URL changes, for example after "Clear".
    <Form
      key={JSON.stringify(filters)}
      action={path}
      scroll={false}
      role="search"
      className="mb-6 grid grid-cols-2 gap-4 panel p-4 lg:grid-cols-[2fr_1fr_1fr_auto]"
    >
      <div className="col-span-2 lg:col-span-1">
        <label htmlFor="q" className="mb-1 block text-sm font-medium">Search</label>
        <input id="q" name="q" type="search" defaultValue={filters.q} placeholder="Destination, operator or city" className="w-full field" />
      </div>
      <Select name="mode" label="Type" anyLabel="All types" value={filters.mode} options={Object.entries(transportModes)} />
      <Select name="status" label="Status" anyLabel="Any status" value={filters.status} options={Object.entries(transportStatuses)} />
      <div className="col-span-2 flex items-end gap-4 lg:col-span-1">
        <button className="btn btn-primary">Search</button>
        <Link href={path} scroll={false} className="btn btn-soft">Clear</Link>
      </div>
    </Form>
  )
}
