export const divisions = {
  barishal: 'Barishal',
  chattogram: 'Chattogram',
  dhaka: 'Dhaka',
  khulna: 'Khulna',
  mymensingh: 'Mymensingh',
  rajshahi: 'Rajshahi',
  rangpur: 'Rangpur',
  sylhet: 'Sylhet',
}

export const accommodationTypes = { hotel: 'Hotel', resort: 'Resort', guest_house: 'Guest house' }

export const transportModes = { bus: 'Bus', train: 'Train', launch: 'Launch', flight: 'Flight', car: 'Car' }

// How much comfort travelers want. It decides the bus or train class, the rooms and the food together.
export const travelStyles = { budget: 'Budget', standard: 'Standard', comfort: 'Comfort' }
export const styleHint = 'Budget: non-AC bus and simple rooms. Standard: AC bus and middle-priced rooms. Comfort: the best seats and rooms.'

const classNames = {
  bus: { budget: 'Non-AC', standard: 'AC', comfort: 'Sleeper or business class' },
  train: { budget: 'Shovan chair', standard: 'Snigdha', comfort: 'AC seat or berth' },
  launch: { budget: 'Deck', standard: 'Shared cabin', comfort: 'Private cabin' },
  flight: { budget: 'Cheapest ticket', standard: 'Usual ticket', comfort: 'Flexible ticket' },
  car: { budget: 'Small car', standard: 'Usual car', comfort: 'Large car' },
}
// The class that a fare is for, such as "AC", or undefined when it is for everyone.
export const className = (mode, style) => classNames[mode]?.[style]

// How people travel between cities, and on the way to a destination.
export const cityModes = { bus: 'Bus', train: 'Train', flight: 'Flight', launch: 'Launch' }
export const stepModes = {
  ...cityModes, local: 'Local transport', cng: 'CNG', auto: 'Auto-rickshaw', rickshaw: 'Rickshaw', leguna: 'Leguna', car: 'Private car', boat: 'Boat', walk: 'Walk',
}

export const transportStatuses = { on_time: 'On time', delayed: 'Delayed', cancelled: 'Cancelled' }

const numberFormat = new Intl.NumberFormat('en-IN')
export const taka = (amount) => `৳${numberFormat.format(amount)}`
export const takaRange = ([lowest, highest]) => (lowest === highest ? taka(lowest) : `${taka(lowest)}–${taka(highest)}`)

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Dhaka' })
export const formatDate = (value) => dateFormat.format(new Date(value))

const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
// For plain dates such as "2026-12-31", optionally some days later.
export function formatDay(date, daysLater = 0) {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + daysLater)
  return dayFormat.format(day)
}

export function transportDetails({ mode, style, origin, departure_time: departs, duration_minutes: minutes }) {
  return [
    className(mode, style),
    `From ${origin}`,
    departs && `departs ${departs.slice(0, 5)}`,
    minutes && `about ${Math.floor(minutes / 60)} h ${minutes % 60} min`,
  ].filter(Boolean).join(', ')
}
