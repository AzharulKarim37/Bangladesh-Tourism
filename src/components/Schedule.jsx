import Icon from './Icon'
import { taka } from '@/lib/format'
import { entryKinds, formatTime } from '@/lib/trip-entries'

// What happens on one day. children(entry): buttons for the entry, on pages where it can be changed.
export default function Schedule({ entries, children }) {
  if (entries.length === 0) return null
  return (
    <ol className="mt-4">
      {entries.map((entry, index) => (
        <li key={entry.id} className="relative flex break-inside-avoid gap-4 pb-5 last:pb-0">
          {index < entries.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-5 top-10 w-px bg-brand-200" />}
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-900"><Icon name={entryKinds[entry.kind].icon} /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <p className="text-sm font-medium text-bloom-600">
                {entry.start_time && <><time dateTime={entry.start_time.slice(0, 5)}>{formatTime(entry.start_time)}</time> · </>}{entryKinds[entry.kind].label}
              </p>
              {entry.cost_bdt !== null && <p className="font-semibold">{entry.cost_bdt === 0 ? 'Free' : taka(entry.cost_bdt)}</p>}
            </div>
            <h4 className="break-words font-semibold">{entry.title}</h4>
            {entry.details && <p className="mt-0.5 whitespace-pre-line break-words text-sm leading-relaxed text-brand-900">{entry.details}</p>}
            {entry.link && (
              <a href={entry.link} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-soft btn-small mt-2">
                Open link<span className="sr-only"> for {entry.title} in a new tab</span>
              </a>
            )}
            {children?.(entry)}
          </div>
        </li>
      ))}
    </ol>
  )
}
