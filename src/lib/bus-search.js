// The rules behind the bus pages. No database access, so they are easy to test.
import { distanceKm } from './explore'
import { takaRange } from './format'
import { findStart } from './starts'

const NEAR_KM = 30 // a bus that ends this close counts as going there
const MAX_DETOUR = 1.6 // a change of bus must not make the way much longer than a straight line

const time = (value) => value?.slice(0, 5) ?? null
const otherTown = (route, slug) => (route.town_a === slug ? route.town_b : route.town_b === slug ? route.town_a : null)

// Fares as [lowest, highest], or null.
const range = (low, high) => (low == null ? null : [low, high ?? low])
export const nonAcFare = (service) => range(service.nonac_fare, service.nonac_fare_max)
export const acFare = (service) => range(service.ac_fare, service.ac_fare_max)
export const fareText = (fare) => (fare ? takaRange(fare) : null)

// When the buses of a company leave this town: "05:30 to 23:55", one time, or null.
export function busHours(service, route, from) {
  const [first, last] = route.town_a === from ? [service.first_a, service.last_a] : [service.first_b, service.last_b]
  return first ? { first: time(first), last: last === first ? null : time(last) } : null
}

// The companies on a route, cheapest first. kind: 'nonac', 'ac' or '' for both. Cancelled ones come last.
export function companiesOf(route, kind = '') {
  const price = (service) => Math.min(...(kind === 'ac' ? [acFare(service)] : kind === 'nonac' ? [nonAcFare(service)] : [nonAcFare(service), acFare(service)])
    .map((fare) => fare?.[0] ?? Infinity))
  return route.services
    .filter((service) => !kind || (kind === 'ac' ? acFare(service) : nonAcFare(service)))
    .toSorted((a, b) => Number(a.status === 'cancelled') - Number(b.status === 'cancelled') || price(a) - price(b) || a.company.localeCompare(b.company))
}

// target: a town or a destination. Returns { direct, change }:
// direct: { route, end, remaining } for the bus that ends nearest to the target, or null.
// change: { via, routes, end, remaining } with two buses, only when no direct bus ends near the target.
export function findBuses(routes, from, target) {
  const used = routes.filter(({ services }) => services.length)
  const whole = distanceKm(from, target)
  const ends = used.filter((route) => otherTown(route, from.slug)).map((route) => {
    const end = findStart(otherTown(route, from.slug))
    return { route, end, remaining: distanceKm(end, target) }
  }).sort((a, b) => a.remaining - b.remaining)
  // A bus is only useful when it covers more than half of the way.
  const direct = ends[0] && ends[0].remaining < whole / 2 ? ends[0] : null
  if (direct && direct.remaining <= NEAR_KM) return { direct, change: null }

  const changes = ends.flatMap(({ route, end: via }) => used
    .filter((next) => next !== route && otherTown(next, via.slug) && otherTown(next, via.slug) !== from.slug)
    .map((next) => {
      const end = findStart(otherTown(next, via.slug))
      return { via, routes: [route, next], end, remaining: distanceKm(end, target), length: distanceKm(from, via) + distanceKm(via, end) }
    }))
    .filter(({ remaining, length }) => length <= whole * MAX_DETOUR && remaining < whole / 2 && remaining < (direct?.remaining ?? Infinity) - NEAR_KM)
    .sort((a, b) => a.remaining - b.remaining || a.length - b.length)
  return { direct, change: changes[0] ?? null }
}

// The middle half of the companies, so one very cheap or very expensive bus does not decide the price.
function usualFare(fares) {
  const sorted = fares.toSorted((a, b) => a[0] + a[1] - b[0] - b[1])
  const skip = Math.floor(sorted.length / 4)
  const middle = sorted.slice(skip, sorted.length - skip)
  return [Math.min(...middle.map(([low]) => low)), Math.max(...middle.map(([, high]) => high))]
}

const names = (companies) => `${companies.length} ${companies.length === 1 ? 'company' : 'companies'}: ${companies.slice(0, 3).map(({ company }) => company).join(', ')}${companies.length > 3 ? ' and others' : ''}`

// The first and last known bus from one town, over all companies: ['05:00', '23:55'], or null.
function knownSpan(companies, route, from) {
  const all = companies.map((service) => busHours(service, route, from)).filter(Boolean).flatMap(({ first, last }) => [first, last ?? first]).sort()
  return all.length > 1 && all[0] !== all.at(-1) ? [all[0], all.at(-1)] : null
}
const hoursText = (span) => span && `Known buses leave between ${span[0]} and ${span[1]}`

// Turns the companies of each route into city links for the journey planner and the budget:
// one for non-AC buses and one for AC buses. A bus fare that an admin entered under Journeys comes first.
export function withBusFares(links, routes) {
  const derived = routes.flatMap((route) => {
    const own = links.filter(({ mode, town_a: a, town_b: b, fare_bdt: fare }) => mode === 'bus' && fare !== null
      && ((a === route.town_a && b === route.town_b) || (a === route.town_b && b === route.town_a)))
    return [['budget', nonAcFare], ['standard', acFare]].flatMap(([style, fareOf]) => {
      const companies = route.services.filter((service) => service.status !== 'cancelled' && fareOf(service))
      if (!companies.length || own.some((link) => !link.style || link.style === style)) return []
      const [low, high] = usualFare(companies.map(fareOf))
      const [spanA, spanB] = [route.town_a, route.town_b].map((town) => knownSpan(companies, route, town))
      const dates = companies.map(({ checked_on: checked }) => checked)
      return [{
        id: `bus-${route.id}-${style}`, town_a: route.town_a, town_b: route.town_b, mode: 'bus', style, operator: null,
        fare_bdt: low, fare_max_bdt: high > low ? high : null, duration_minutes: route.duration_minutes,
        departures_a: null, departures_b: null, is_active: true, checked_on: dates.every(Boolean) ? dates.toSorted()[0] : null,
        note: names(companies), hours_a: hoursText(spanA), hours_b: hoursText(spanB), span_a: spanA, span_b: spanB, companies: true,
      }]
    })
  })
  const covered = new Set(derived.flatMap(({ town_a: a, town_b: b }) => [`${a} ${b}`, `${b} ${a}`]))
  // A bus without a fare says nothing more than the companies do.
  return [...links.filter((link) => !(link.mode === 'bus' && link.fare_bdt === null && covered.has(`${link.town_a} ${link.town_b}`))), ...derived]
}
