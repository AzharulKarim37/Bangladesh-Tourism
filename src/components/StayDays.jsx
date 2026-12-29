'use client'

import DayPicker from './DayPicker'
import Stepper from './Stepper'
import { formatDay } from '@/lib/format'

const usual = [2, 3, 5, 7, 14, 30]

// The calendar with what to do next, and the number of nights. stay: from useStay().
export default function StayDays({ stay, fixedCheckIn = false }) {
  const { checkIn, checkOut, nights, hint, maxNights } = stay
  return (
    <>
      <DayPicker {...stay.calendar} />
      {stay.failed && <p role="alert" className="mt-3 text-sm text-red-800">The free days could not be loaded. Choose the month again.</p>}
      <div className="mt-3 flex items-start justify-between gap-3">
        <p role="status" className={`text-sm font-medium ${hint ? 'text-red-800' : ''}`}>
          {hint ?? (!checkIn ? 'Choose your check-in day.' : !checkOut ? `Check-in ${formatDay(checkIn)}. Now choose your check-out day, or the number of nights.` : `${formatDay(checkIn)} to ${formatDay(checkOut)}`)}
        </p>
        {checkIn && !fixedCheckIn && <button type="button" onClick={stay.clear} className="btn btn-soft btn-small shrink-0">Clear days</button>}
      </div>
      {checkIn && (
        <div className="mt-3 border-t border-brand-100 pt-3">
          <Stepper label="Nights" value={nights} max={maxNights} onChange={stay.setNights} />
          <div role="group" aria-label="Usual numbers of nights" className="mt-2 flex flex-wrap gap-1.5">
            {usual.filter((count) => count <= maxNights).map((count) => (
              <button key={count} type="button" aria-pressed={nights === count} onClick={() => stay.setNights(count)} className={`btn btn-small ${nights === count ? 'bg-brand-800 text-surface' : 'btn-secondary'}`}>{count} nights</button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
