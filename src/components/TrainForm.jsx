import Form from 'next/form'

// Values of `to`: "d-" and the address of a destination, or "s-" and the id of a station.
export default function TrainForm({ from, to, date, minDate, stations, destinations }) {
  const stationOptions = (prefix = '') => stations.map(({ id, name }) => <option key={id} value={`${prefix}${id}`}>{name}</option>)
  return (
    <Form key={`${from} ${to} ${date}`} action="/trains" scroll={false} role="search" className="mb-6 grid items-end gap-4 panel p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
      <div>
        <label htmlFor="from" className="mb-1 block text-sm font-medium">From station</label>
        <select id="from" name="from" defaultValue={from} className="w-full field">{stationOptions()}</select>
      </div>
      <div>
        <label htmlFor="to" className="mb-1 block text-sm font-medium">To</label>
        <select id="to" name="to" defaultValue={to} required className="w-full field">
          <option value="">Choose…</option>
          <optgroup label="Destinations">
            {destinations.map(({ slug, name }) => <option key={slug} value={`d-${slug}`}>{name}</option>)}
          </optgroup>
          <optgroup label="Railway stations">{stationOptions('s-')}</optgroup>
        </select>
      </div>
      <div>
        <label htmlFor="date" className="mb-1 block text-sm font-medium">Travel date</label>
        <input id="date" name="date" type="date" min={minDate} defaultValue={date} className="w-full field" />
      </div>
      <button className="btn btn-primary justify-self-start">Find trains</button>
    </Form>
  )
}
