import Link from 'next/link'
import Icon from '@/components/Icon'
import PageHeader from '@/components/PageHeader'
import TransportFilter from '@/components/TransportFilter'
import TransportStatus from '@/components/TransportStatus'
import TransportTabs from '@/components/TransportTabs'
import { taka, transportDetails, transportModes } from '@/lib/format'
import { getTransport, readTransportFilters } from '@/lib/transport'

export const metadata = { title: 'Transport' }

const services = [
  ['/buses', 'bus', 'Buses between cities', 'Compare companies, AC and non-AC fares, and the first and last bus.'],
  ['/trains', 'train', 'Trains by day and time', 'See which intercity trains run on your day, with every stop.'],
  ['/journey', 'route', 'The whole journey', 'Every way to a destination, step by step, with the total fare.'],
]

export default async function TransportPage({ searchParams }) {
  const filters = readTransportFilters(await searchParams)
  const options = await getTransport(filters)

  return (
    <>
      <PageHeader title="Transport" intro="Find a bus or a train between cities, or see what goes straight to a destination." />
      <TransportTabs />
      <ul className="mb-10 grid gap-4 md:grid-cols-3">
        {services.map(([href, icon, title, text]) => (
          <li key={href} className="card card-link relative p-5">
            <span className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-sun-400 text-ink"><Icon name={icon} className="size-6" /></span>
            <h2 className="text-lg font-bold"><Link href={href} className="after:absolute after:inset-0">{title}</Link></h2>
            <p className="mt-1">{text}</p>
          </li>
        ))}
      </ul>
      <h2 className="text-2xl font-bold">Straight to a destination</h2>
      <p className="mb-3 mt-1">Our team updates the status by hand, so check with the operator before you travel.</p>
      <TransportFilter path="/transport" filters={filters} />
      <p role="status" className="mb-4 text-sm text-brand-900/75">{options.length === 1 ? '1 result' : `${options.length} results`}</p>

      {options.length === 0 ? <p>No transport matches your search. Try fewer filters or a different word.</p> : (
        <ul className="divide-y divide-brand-100 card">
          {options.map((option) => (
            <li key={option.id} className="grid gap-x-6 gap-y-3 p-4 sm:grid-cols-[2fr_1fr_auto]">
              <div className="min-w-0">
                <p className="font-medium">
                  {option.origin} to <Link href={`/destinations/${option.destination.slug}`} className="btn btn-soft btn-small">{option.destination.name}</Link>
                </p>
                <p className="mt-1.5 break-words">{transportModes[option.mode]}: {option.operator}</p>
                <p className="text-sm text-brand-900/75">{transportDetails(option)}</p>
              </div>
              <TransportStatus option={option} />
              <div className="sm:w-24 sm:text-right">
                <p>{taka(option.fare_bdt)}</p>
                {option.status !== 'cancelled' && (
                  <Link href={`/book/transport/${option.id}`} aria-label={`Book ${option.operator} to ${option.destination.name}`} className="btn btn-soft btn-small mt-1.5">Book</Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
