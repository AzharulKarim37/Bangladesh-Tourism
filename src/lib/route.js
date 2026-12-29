// Distances along a trip, and the search for a shorter order of its places. No database access.
// Every function takes `km(from, to)`, so it works with real road distances and with estimates.

import { distanceKm } from './explore'

// Used when road distances are not available. Roads are longer than a straight line.
const ROAD_FACTOR = 1.3
export const estimatedKm = (from, to) => distanceKm(from, to) * ROAD_FACTOR

// Smaller savings are not worth changing a plan for.
export const MIN_SAVING_KM = 10

const MAX_EXACT = 10 // with more places, trying every order takes too long
const NEAR_KM = 25
const KM_PER_HOUR = 35 // a careful average for Bangladesh, with traffic and breaks
const MAX_HOURS_PER_DAY = 10

// The steps from the start through all places and back, as [{ from, to, km }].
export function routeLegs(start, places, km) {
  const route = [start, ...places, start]
  return route.slice(1).map((to, index) => ({ from: route[index], to, km: km(route[index], to) }))
}

const routeDistance = (start, stops, km) => (
  routeLegs(start, stops.map((stop) => stop.place), km).reduce((total, leg) => total + leg.km, 0)
)

// Always goes to the closest place that has not been visited yet.
function nearestNeighbour(start, stops, km) {
  const left = [...stops]
  const route = []
  let current = start
  while (left.length) {
    const distances = left.map((stop) => km(current, stop.place))
    const [next] = left.splice(distances.indexOf(Math.min(...distances)), 1)
    route.push(next)
    current = next.place
  }
  return route
}

// 2-opt: reverses a part of the route whenever that makes it shorter, until nothing helps.
// km must be the same in both directions.
function twoOpt(start, stops, km) {
  const route = [{ place: start }, ...stops, { place: start }]
  const between = (a, b) => km(route[a].place, route[b].place)
  let improved = true
  while (improved) {
    improved = false
    for (let from = 1; from < route.length - 2; from++) {
      for (let to = from + 1; to < route.length - 1; to++) {
        const before = between(from - 1, from) + between(to, to + 1)
        const after = between(from - 1, to) + between(from, to + 1)
        if (after < before - 0.001) {
          route.splice(from, to - from + 1, ...route.slice(from, to + 1).reverse())
          improved = true
        }
      }
    }
  }
  return route.slice(1, -1)
}

// Tries every order, by remembering the best way to reach each group of places. Only for short trips.
// Uses the real distance in each direction. Between orders of about the same length, the one that changes
// the user's own order least wins: moving a place costs a little, never more than about 3 km in total.
function bestOrder(start, stops, km) {
  const count = stops.length
  const between = stops.map((a) => stops.map((b) => km(a.place, b.place)))
  const size = 1 << count
  const moved = (index, position) => Math.abs(index - position) * (5 / count ** 2)
  const best = Array.from({ length: size }, () => new Array(count).fill(Infinity))
  const before = Array.from({ length: size }, () => new Array(count).fill(-1))
  stops.forEach((stop, index) => { best[1 << index][index] = km(start, stop.place) + moved(index, 0) })
  for (let group = 1; group < size; group++) {
    const position = group.toString(2).replaceAll('0', '').length
    for (let last = 0; last < count; last++) {
      if (best[group][last] === Infinity) continue
      for (let next = 0; next < count; next++) {
        if (group & (1 << next)) continue
        const total = best[group][last] + between[last][next] + moved(next, position)
        const bigger = group | (1 << next)
        if (total < best[bigger][next]) {
          best[bigger][next] = total
          before[bigger][next] = last
        }
      }
    }
  }
  let group = size - 1
  const home = stops.map((stop, index) => best[group][index] + km(stop.place, start))
  let last = home.indexOf(Math.min(...home))
  const route = []
  while (last !== -1) {
    route.unshift(stops[last])
    const previous = before[group][last]
    group &= ~(1 << last)
    last = previous
  }
  return route
}

function goodOrder(start, stops, km) {
  if (stops.length <= MAX_EXACT) return bestOrder(start, stops, km)
  // One-way roads make the two directions slightly different, so this search uses the average.
  const average = (a, b) => (km(a, b) + km(b, a)) / 2
  return [twoOpt(start, stops, average), twoOpt(start, nearestNeighbour(start, stops, average), average)]
    .sort((a, b) => routeDistance(start, a, km) - routeDistance(start, b, km))[0]
}

// Two neighbours in the new order that the old order visits apart: the clearest reason for the change.
function closestPair(oldStops, newStops, km) {
  const position = new Map(oldStops.map(({ id }, index) => [id, index]))
  return newStops.slice(1)
    .map((stop, index) => ({ a: newStops[index], b: stop }))
    .filter(({ a, b }) => a.place.id !== b.place.id && Math.abs(position.get(a.id) - position.get(b.id)) > 1)
    .map(({ a, b }) => ({ from: a.place, to: b.place, km: km(a.place, b.place) }))
    .sort((a, b) => a.km - b.km)[0] ?? null
}

// stops: [{ id, day, place }] in travel order. Each day keeps its number of places.
// Returns { stops, distance, saving, closest } for a shorter order, or null when there is no clear improvement.
export function suggestRoute(start, stops, km) {
  if (stops.length < 2) return null
  const best = goodOrder(start, stops, km)
  const distance = routeDistance(start, best, km)
  const saving = routeDistance(start, stops, km) - distance
  if (saving < MIN_SAVING_KM) return null
  return {
    stops: best.map(({ id, place }, index) => ({ id, place, day: stops[index].day })),
    distance: Math.round(distance),
    saving: Math.round(saving),
    closest: closestPair(stops, best, km),
  }
}

// The legs of a trip for showing: the day of each leg, the km so far, and the place of the trip that a leg
// passes again on its way. The way home belongs to the last day of the trip.
export function describeLegs(start, stops, km, days) {
  const places = [start, ...new Map(stops.map(({ place }) => [place.id, place])).values()]
  let total = 0
  return routeLegs(start, stops.map((stop) => stop.place), km).map((leg, index) => {
    total += leg.km
    const passes = places
      .filter((place) => place.id !== leg.from.id && place.id !== leg.to.id)
      .map((place) => ({ place, first: km(leg.from, place), detour: km(leg.from, place) + km(place, leg.to) - leg.km }))
      // Close to both ends would say little, such as a neighbouring beach.
      .filter(({ first, detour }) => first > NEAR_KM && leg.km - first > NEAR_KM && detour < Math.max(5, leg.km * 0.05))
      .sort((a, b) => a.detour - b.detour)[0]
    return { ...leg, day: stops[index]?.day ?? days, total, passes: passes?.place ?? null }
  })
}

export const travelHours = (km) => Math.max(1, Math.round(km / KM_PER_HOUR))

// The days with more travel than most people can manage, as [{ day, km }].
export function longDays(legs) {
  const byDay = new Map()
  for (const leg of legs) byDay.set(leg.day, (byDay.get(leg.day) ?? 0) + leg.km)
  return [...byDay].map(([day, km]) => ({ day, km })).filter(({ km }) => km / KM_PER_HOUR > MAX_HOURS_PER_DAY)
}
