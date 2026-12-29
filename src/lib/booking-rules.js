export const MAX_ROOMS = 20
export const MAX_PEOPLE = 50

const DAY_MS = 24 * 60 * 60 * 1000

// Today's date in Bangladesh, as "2026-12-31".
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())

export const nightsBetween = (checkIn, checkOut) => Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / DAY_MS)

// Shown while the form is filled in. The database calculates the final total itself.
// Returns null until the values make sense.
export function transportTotal(price, seats) {
  const amount = price * Number(seats)
  return Number.isInteger(amount) && amount > 0 ? amount : null
}

export const bookingStatuses = {
  pending: 'Waiting for confirmation',
  confirmed: 'Confirmed',
  rejected: 'Not available',
  cancelled: 'Cancelled',
}
