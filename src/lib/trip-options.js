import { accommodationTypes, styleHint, transportModes, travelStyles } from './format'
import { startOptions } from './starts'

export const MAX_DAYS = 30
export const MAX_TRAVELERS = 50

export const tripFields = [
  { name: 'title', label: 'Trip name', wide: true, placeholder: 'Winter trip to Sylhet' },
  { name: 'start_point', label: 'Starting from', type: 'select', options: startOptions },
  { name: 'start_date', label: 'Start date (optional)', type: 'date', hint: 'Needed for season and weekend prices' },
  { name: 'days', label: 'Number of days', type: 'number', min: 1, max: MAX_DAYS },
  { name: 'travelers', label: 'Travelers', type: 'number', min: 1, max: MAX_TRAVELERS },
  { name: 'transport_mode', label: 'Main transport', type: 'select', options: Object.entries(transportModes) },
  { name: 'accommodation_type', label: 'Where you will stay', type: 'select', options: Object.entries(accommodationTypes) },
  { name: 'travel_style', label: 'Travel style', type: 'select', options: Object.entries(travelStyles), hint: styleHint, wide: true },
]

// The ways to travel that the destination search compares.
export const searchModes = ['bus', 'train', 'car'].map((mode) => [mode, transportModes[mode]])

export const defaultTrip = { days: 3, travelers: 2, transport_mode: 'bus', accommodation_type: 'hotel', travel_style: 'standard' }
