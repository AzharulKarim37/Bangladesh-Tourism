// Search, filter and distance rules. No database access, so they are easy to test.

import { travelStyles } from './format'
import { readDay } from './seasons'
import { MAX_DAYS, MAX_TRAVELERS, defaultTrip, searchModes } from './trip-options'

const filterNames = ['q', 'division', 'category', 'interest', 'sort']

// Turns URL parameters into plain strings. A repeated parameter uses its first value.
export function readFilters(params, names = filterNames) {
  return Object.fromEntries(names.map((name) => {
    const value = Array.isArray(params[name]) ? params[name][0] : params[name]
    return [name, (value ?? '').trim()]
  }))
}

// Keeps a number from the address within its allowed range.
export function readNumber(value, fallback, max) {
  const number = Number.parseInt(value, 10)
  return Number.isNaN(number) ? fallback : Math.min(Math.max(number, 1), max)
}

function readAmount(value) {
  const amount = Number.parseInt(value, 10)
  return amount >= 0 ? Math.min(amount, 100_000_000) : null
}

// The trip a visitor wants to pay for. `active` is false until they enter an amount or a number of days.
export function readTripSearch(params) {
  const amounts = [readAmount(params.min), readAmount(params.max)]
  const [min, max] = amounts.includes(null) ? amounts : amounts.toSorted((a, b) => a - b)
  return {
    min, max,
    days: readNumber(params.days, defaultTrip.days, MAX_DAYS),
    travelers: readNumber(params.travelers, defaultTrip.travelers, MAX_TRAVELERS),
    transportMode: searchModes.some(([mode]) => mode === params.by) ? params.by : defaultTrip.transport_mode,
    travelStyle: Object.hasOwn(travelStyles, params.style) ? params.style : defaultTrip.travel_style,
    startDate: readDay(params.date),
    active: min !== null || max !== null || readNumber(params.days, null, MAX_DAYS) !== null,
  }
}

// The categories and interests in use, as [[value, text]] sorted by text.
export function filterOptions(destinations) {
  const byText = (a, b) => a[1].localeCompare(b[1])
  const categories = new Map(destinations.map(({ category }) => [category.slug, category.name]))
  const interests = new Set(destinations.flatMap(({ tags }) => tags.map((tag) => tag.name)))
  return {
    categories: [...categories].sort(byText),
    interests: [...interests].map((name) => [name, name[0].toUpperCase() + name.slice(1)]).sort(byText),
  }
}

export function filterDestinations(destinations, { q, division, category, interest, sort }) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)

  const matches = destinations.filter((place) => {
    if (division && place.division !== division) return false
    if (category && place.category.slug !== category) return false
    if (interest && !place.tags.some((tag) => tag.name === interest)) return false
    if (!words.length) return true

    const text = [
      place.name, place.district, place.division, place.summary, place.category.name,
      ...place.tags.map((tag) => tag.name),
      ...place.attractions.map((attraction) => attraction.name),
    ].join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  })

  // The list arrives sorted by name, which stays the order between equal places.
  if (sort === 'popular') return matches.sort((a, b) => b.favorite_count - a.favorite_count)
  if (sort === 'rating') return matches.sort((a, b) => b.rating_average - a.rating_average)
  if (sort === 'cost') return matches.sort((a, b) => a.daily_cost_bdt - b.daily_cost_bdt)
  return matches
}

// Straight-line distance in kilometres (haversine formula). Road distance is longer.
export function distanceKm(a, b) {
  const rad = (degrees) => (degrees * Math.PI) / 180
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2
    + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

export function nearestTo(place, destinations, count) {
  return destinations
    .filter((other) => other.id !== place.id)
    .map((other) => ({ ...other, distance: Math.round(distanceKm(place, other)) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count)
}
