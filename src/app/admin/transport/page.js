import Link from 'next/link'
import TransportStatusForm from '@/components/admin/TransportStatusForm'
import AdminsOnly from '@/components/AdminsOnly'
import TransportFilter from '@/components/TransportFilter'
import { taka, transportDetails, transportModes } from '@/lib/format'
import { getTransport, readTransportFilters } from '@/lib/transport'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Manage transport' }

export default async function AdminTransportPage({ searchParams }) {
  const user = await requireUser('/admin/transport')
  if (user.role !== 'admin') return <AdminsOnly />

  const filters = readTransportFilters(await searchParams)
  const options = await getTransport(filters, { includeHidden: true })

  return (
    <>
      <h1 className="page-title">Transport</h1>
      <p className="mb-6 mt-1 text-brand-900/75">
        Change a status here. To add transport, open its <Link href="/admin/destinations" className="btn btn-soft btn-small">destination</Link>.
      </p>
      <TransportFilter path="/admin/transport" filters={filters} />
      <p role="status" className="mb-4 text-sm text-brand-900/75">{options.length === 1 ? '1 result' : `${options.length} results`}</p>

      {options.length === 0 ? <p>No transport matches your search.</p> : (
        <ul className="space-y-4">
          {options.map((option) => (
            <li key={option.id} className="card p-4">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <div className="min-w-0">
                  <h2 className="break-words font-semibold">
                    {option.destination.name}, {transportModes[option.mode].toLowerCase()}: {option.operator}
                    {!(option.is_active && option.destination.is_published) && <span className="font-normal text-brand-900/75"> (hidden)</span>}
                  </h2>
                  <p className="text-sm text-brand-900/75">{transportDetails(option)}, {taka(option.fare_bdt)}</p>
                </div>
                <Link
                  href={`/admin/destinations/${option.destination.id}#transport_options`}
                  aria-label={`Edit ${option.operator} to ${option.destination.name}`}
                  className="btn btn-soft btn-small"
                >
                  Edit details
                </Link>
              </div>
              <TransportStatusForm id={option.id} status={option.status} note={option.status_note} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
