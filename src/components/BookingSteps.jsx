import Icon from './Icon'
import { bookingSteps } from '@/lib/payments'

// How far a room booking is, from confirmed to checked out.
export default function BookingSteps({ booking }) {
  const steps = bookingSteps(booking)
  const next = steps.findIndex(([, done]) => !done)
  return (
    <ol className="grid grid-cols-5 gap-1">
      {steps.map(([name, done], index) => (
        <li key={name} aria-current={index === next ? 'step' : undefined} className="relative flex flex-col items-center gap-1.5 text-center text-xs sm:text-sm">
          {index > 0 && <span aria-hidden="true" className={`absolute right-1/2 top-4 h-1 w-full ${done ? 'bg-green-700' : 'bg-brand-100'}`} />}
          <span className={`relative z-10 flex size-9 items-center justify-center rounded-full font-bold ${done ? 'bg-green-700 text-white' : index === next ? 'bg-sun-400 text-ink' : 'bg-brand-100 text-brand-900'}`}>
            {done ? <Icon name="check" /> : index + 1}
          </span>
          <span className={index === next || done ? 'font-semibold' : 'text-brand-900/75'}>{name}<span className="sr-only">{done ? ': done' : ''}</span></span>
        </li>
      ))}
    </ol>
  )
}
