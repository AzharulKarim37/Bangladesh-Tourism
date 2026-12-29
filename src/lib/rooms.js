// Rules for booking a room in a partner hotel. No database access.
import { MAX_ROOMS, nightsBetween, today } from './booking-rules'
import { addDays, readDay } from './seasons'

export const MAX_STAY = 365 // nights
export const MAX_AHEAD = 365 // days
export const CALENDAR_DAYS = 14

const readCount = (value, fallback, max) => (/^\d{1,3}$/.test(value ?? '') && Number(value) >= 1 && Number(value) <= max ? Number(value) : fallback)

// The stay from the page address: { checkIn, checkOut, nights, guests, rooms, numbers }. Dates that make no sense become the nearest sensible ones.
export function readStay({ in: from, out: to, guests, rooms, no }) {
  const first = today()
  const wanted = readDay(from) ?? addDays(first, 1)
  const checkIn = wanted < first ? first : wanted > addDays(first, MAX_AHEAD) ? addDays(first, MAX_AHEAD) : wanted
  const end = readDay(to)
  const checkOut = !end || end <= checkIn ? addDays(checkIn, 1) : end > addDays(checkIn, MAX_STAY) ? addDays(checkIn, MAX_STAY) : end
  return { checkIn, checkOut, nights: nightsBetween(checkIn, checkOut), guests: readCount(guests, 2, 50), rooms: readCount(rooms, 1, MAX_ROOMS), numbers: numbersOf(typeof no === 'string' ? no : '').slice(0, MAX_ROOMS) }
}

export const stayQuery = ({ checkIn, checkOut, guests, rooms, numbers }) => new URLSearchParams({ in: checkIn, out: checkOut, guests, rooms, ...(numbers?.length && { no: numbers.join(',') }) }).toString()

// What one room type offers for a stay. days: from getAvailability(), covering at least the nights of the stay.
// numbers: the chosen room numbers, if any. problem: why it cannot be booked, or null.
export function roomOffer(room, days, { checkIn, checkOut, guests, rooms, numbers = [] }) {
  const nights = days.filter(({ room_id: id, day }) => id === room.id && day >= checkIn && day < checkOut).toSorted((a, b) => a.day.localeCompare(b.day))
  const free = nights.length ? Math.min(...nights.map((night) => night.free)) : 0
  const booked = room.numbers?.length ? numbers.filter((number) => nights.some(({ taken }) => taken?.includes(number))) : []
  const problem = booked.length ? `Room ${booked.join(', ')} is booked on these days` : free === 0 ? 'Not available on these days'
    : free < rooms ? `Only ${free} left on these days`
      : guests > rooms * room.max_guests ? `Choose at least ${Math.ceil(guests / room.max_guests)} rooms for ${guests} guests` : null
  return { room, nights, free, problem, total: nights.reduce((sum, night) => sum + night.price, 0) * rooms }
}

// ---------- Room numbers ----------

// "501, 502" as a list.
export const numbersOf = (text) => [...new Set((text ?? '').toUpperCase().split(/\s*,\s*/).map((number) => number.trim()).filter(Boolean))]

// What an admin types: "501, 502" or "501-510", also on more lines.
export function parseNumbers(text) {
  return text.toUpperCase().replace(/\s*[-–]\s*/g, '-').split(/[\s,;]+/).filter(Boolean).flatMap((part) => {
    const [, from, to] = /^(\d{1,6})-(\d{1,6})$/.exec(part) ?? []
    if (!from || Number(to) < Number(from) || Number(to) - Number(from) >= 500) return part
    return Array.from({ length: Number(to) - Number(from) + 1 }, (_, index) => String(Number(from) + index).padStart(from.length, '0'))
  })
}

// Whether a room is booked on one of the nights.
export const isNumberTaken = (days, roomId, number, checkIn, checkOut) => days.some(({ room_id: id, day, taken }) => id === roomId && day >= checkIn && day < checkOut && taken?.includes(number))

// For the calendar: a day is only free when all chosen rooms are.
export const holdNumbers = (days, roomId, numbers) => (numbers.length === 0 ? days
  : days.map((entry) => (entry.room_id === roomId && entry.taken?.some((number) => numbers.includes(number)) ? { ...entry, free: 0 } : entry)))

export const readFacilities = (text) => (text ?? '').split('\n').map((line) => line.trim()).filter(Boolean)

export const bookingNumber = (id) => `BT-${String(id).padStart(5, '0')}`

// ---------- Search for kinds of rooms ----------

export const roomKinds = { single: 'Single', double: 'Double', twin: 'Twin', triple: 'Triple', family: 'Family', deluxe: 'Deluxe', suite: 'Suite', dormitory: 'Dormitory' }
export const quickRooms = ['Single', 'Double', 'Twin', 'Family', 'Deluxe', 'Suite', 'AC', 'Non-AC']
export const acLabel = ({ has_ac: ac }) => (ac === true ? 'AC' : ac === false ? 'Non-AC' : null)

const ignored = new Set(['room', 'rooms', 'bed', 'beds', 'bedded', 'with', 'and', 'a', 'the', 'in', 'hotel', 'hotels'])

// Different spellings become the same word: "Non A/C", "non-ac" and "without AC" are all "nonac".
function wordsOf(text) {
  return text.toLowerCase()
    .replace(/a\s?[/.]\s?c\b\.?|air[\s-]*condition\w*/g, 'ac')
    .replace(/\b(non|no|without)[\s-]*ac\b/g, 'nonac')
    .replace(/\bdelux\b|\bdlx\b/g, 'deluxe')
    .split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)
}

// extra: more text that may match, such as the name of the hotel and the place.
export function matchesRoom(room, query, extra = '') {
  const wanted = wordsOf(query ?? '').filter((word) => !ignored.has(word))
  if (!wanted.length) return true
  const numbers = (room.numbers ?? []).map((number) => number.toLowerCase())
  let words = wordsOf([room.name, roomKinds[room.kind], room.beds, ...[room.facilities ?? []].flat(), extra].filter(Boolean).join(' '))
  // What the admin chose counts more than what the text says.
  if (room.has_ac != null) words = [...words.filter((word) => word !== 'ac' && word !== 'nonac'), room.has_ac ? 'ac' : 'nonac']
  return wanted.every((want) => numbers.includes(want) || words.some((word) => (want === 'ac' ? word === 'ac' : word.startsWith(want) || (want.endsWith('s') && word === want.slice(0, -1)))))
}

export const togglesOn = (query, name) => wordsOf(query).includes(wordsOf(name)[0])

// Adds or removes a word. AC and Non-AC exclude each other.
export function toggleWord(query, name) {
  const [word] = wordsOf(name)
  const words = wordsOf(query)
  if (words.includes(word)) return words.filter((other) => other !== word).map(show).join(' ')
  const opposite = { ac: 'nonac', nonac: 'ac' }[word]
  return [...words.filter((other) => other !== opposite), word].map(show).join(' ')
}
const show = (word) => ({ ac: 'AC', nonac: 'Non-AC' })[word] ?? word

// For changing a booking: its own rooms count as free on the nights it already has, and keep their price.
export function withOwnNights(days, booking) {
  const own = new Map((booking.night_prices ?? []).map(({ day, price }) => [day, price]))
  const seen = new Set()
  const numbers = numbersOf(booking.room_numbers)
  const all = days.map((entry) => {
    if (entry.room_id !== booking.room_id || !own.has(entry.day)) return entry
    seen.add(entry.day)
    return { ...entry, price: own.get(entry.day), free: entry.free + booking.rooms, taken: entry.taken?.filter((number) => !numbers.includes(number)) }
  })
  // Nights before today are not in the free days.
  for (const [day, price] of own) if (!seen.has(day)) all.push({ room_id: booking.room_id, day, price, free: booking.rooms })
  return all
}
