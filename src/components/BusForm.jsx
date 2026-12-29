import Form from 'next/form'
import Select from './Select'
import { startOptions } from '@/lib/starts'

// Values of `to`: "d-" and the address of a destination, or "t-" and the slug of a town.
export default function BusForm({ from, to, kind, destinations }) {
  return (
    <Form key={`${from} ${to} ${kind}`} action="/buses" scroll={false} role="search" className="mb-6 grid items-end gap-4 panel p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
      <Select name="from" label="From" value={from} options={startOptions} />
      <div>
        <label htmlFor="to" className="mb-1 block text-sm font-medium">To</label>
        <select id="to" name="to" defaultValue={to} required className="w-full field">
          <option value="">Choose…</option>
          <optgroup label="Destinations">
            {destinations.map(({ slug, name }) => <option key={slug} value={`d-${slug}`}>{name}</option>)}
          </optgroup>
          <optgroup label="Cities">
            {startOptions.map(([slug, name]) => <option key={slug} value={`t-${slug}`}>{name}</option>)}
          </optgroup>
        </select>
      </div>
      <Select name="kind" label="Bus type" value={kind} anyLabel="AC and non-AC" options={[['nonac', 'Non-AC'], ['ac', 'AC']]} />
      <button className="btn btn-primary justify-self-start">Find buses</button>
    </Form>
  )
}
