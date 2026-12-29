import { MAX_PEOPLE } from './booking-rules'
import { startOptions } from './starts'
import { MAX_DAYS } from './trip-options'

// What we ask when a user wants a trip plan.
export const planFields = [
  { name: 'start_point', label: 'Starting from', type: 'select', options: startOptions },
  { name: 'start_date', label: 'First day (optional)', type: 'date' },
  { name: 'days', label: 'Number of days', type: 'number', min: 1, max: MAX_DAYS },
  { name: 'travelers', label: 'Travelers', type: 'number', min: 1, max: MAX_PEOPLE },
  { name: 'budget', label: 'Your budget for everyone, in taka (optional)', type: 'number', min: 1, step: 500, wide: true, placeholder: '15000' },
]
