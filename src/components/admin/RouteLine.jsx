import { stepModes, taka } from '@/lib/format'
import { formatDuration } from '@/lib/train-search'
import Icon from '../Icon'

const fare = ({ fare_bdt: lowest, fare_max_bdt: highest }) => (lowest === null ? 'no fare' : `${taka(lowest)}${highest ? `–${taka(highest)}` : ''}`)

// The stops of a local route in one line, with the vehicle, fare and time between them.
export default function RouteLine({ start, steps }) {
  return (
    <>
      <p className="sr-only">{[start, ...steps.map((step) => step.to_name)].join(' → ')}</p>
      <ol aria-hidden="true" className="flex flex-wrap items-center gap-x-2 gap-y-3">
        <li className="flex items-center gap-1.5 font-bold"><Icon name="pin" className="size-5 text-bloom-600" />{start}</li>
        {steps.map((step) => (
          <li key={step.id} className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-sm">
              <Icon name={step.mode} className="size-4.5" />
              {[stepModes[step.mode], fare(step), step.duration_minutes && formatDuration(step.duration_minutes)].filter(Boolean).join(', ')}
            </span>
            <span>→</span>
            <span className="font-bold">{step.to_name}</span>
          </li>
        ))}
      </ol>
    </>
  )
}
