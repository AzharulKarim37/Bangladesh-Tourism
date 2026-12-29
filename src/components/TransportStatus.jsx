import { formatDate, transportStatuses } from '@/lib/format'

const colors = {
  on_time: 'bg-brand-100 text-brand-900',
  delayed: 'bg-amber-100 text-amber-900',
  cancelled: 'bg-red-100 text-red-900',
}

export default function TransportStatus({ option: { status, status_note: note, status_updated_at: updated } }) {
  return (
    <div className="text-sm">
      <span className={`inline-block rounded px-2 py-1 ${colors[status]}`}>{transportStatuses[status]}</span>
      {status !== 'on_time' && note && <p className="mt-1 break-words">{note}</p>}
      {updated && <p className="mt-1 text-brand-900/75">Updated {formatDate(updated)}</p>}
    </div>
  )
}
