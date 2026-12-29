// Train search rules. No database access, so they are easy to test.
import { distanceKm } from './explore'
import { hasPosition } from './stays'

const DAY = 24 * 60
export const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

// Adds minutes counted from midnight of the day the train starts, so 01:20 on the second night is 1,520.
function withMinutes(stops) {
  let previous = 0
  const next = (time) => {
    if (!time) return null
    let minutes = toMinutes(time) + Math.floor(previous / DAY) * DAY
    if (minutes < previous) minutes += DAY
    previous = minutes
    return minutes
  }
  return stops.map((stop) => ({ ...stop, arrives: next(stop.arrival), leaves: next(stop.departure) }))
}

// One search asks for the stops of the same train many times.
const timedStops = new WeakMap()
function stopsOf(train) {
  if (!timedStops.has(train)) timedStops.set(train, withMinutes(train.stops))
  return timedStops.get(train)
}

// Whether the train that leaves this stop on `date` runs. After midnight, it is the train that started the day before.
function runsOn(date, offDay, leaves) {
  if (offDay === null) return true
  const start = new Date(`${date}T00:00:00Z`)
  start.setUTCDate(start.getUTCDate() - Math.floor(leaves / DAY))
  return start.getUTCDay() !== offDay
}

// A place that is this much nearer than the start is worth a train ride.
const WORTH_IT = 0.6
const SIMILAR_KM = 10

// Trains that leave `from` and go to, or near, the target. Each one ends at its stop nearest to the target.
// from: a station. target: { latitude, longitude, stationId }, where stationId is only set for a station.
export function searchTrains(trains, from, target, date) {
  const left = (station) => {
    if (station.id === target.stationId) return 0
    return hasPosition(station) && hasPosition(target) ? distanceKm(station, target) : Infinity
  }
  const whole = left(from)

  const found = trains.flatMap((train) => {
    const stops = stopsOf(train)
    const start = stops.findIndex((stop) => stop.station.id === from.id && stop.leaves !== null)
    if (start === -1) return []
    let end = -1
    for (let index = start + 1; index < stops.length; index += 1) {
      if (end === -1 || left(stops[index].station) < left(stops[end].station)) end = index
    }
    if (end === -1) return []
    const remaining = left(stops[end].station)
    if (remaining > 0 && !(remaining < whole * WORTH_IT)) return []
    const { leaves } = stops[start]
    const arrives = stops[end].arrives ?? stops[end].leaves
    return [{
      train, stops, start, end, remaining, leaves, arrives,
      minutes: arrives - leaves,
      nextDay: Math.floor(arrives / DAY) - Math.floor(leaves / DAY),
      runs: train.status !== 'cancelled' && runsOn(date, train.off_day, leaves),
    }]
  })

  const best = Math.min(...found.map(({ remaining }) => remaining))
  return found
    .filter(({ remaining }) => remaining <= best + SIMILAR_KM)
    .sort((a, b) => Number(b.runs) - Number(a.runs) || (a.leaves % DAY) - (b.leaves % DAY))
}

// The busiest station near a point, or the nearest one when none is near.
export function stationNear(point, stations, trains, km = 15) {
  const list = stations.filter(hasPosition).map((station) => ({ ...station, distance: distanceKm(point, station) }))
  const uses = (station) => trains.filter((train) => train.stops.some((stop) => stop.station.id === station.id)).length
  const near = list.filter(({ distance }) => distance <= km)
  if (near.length) return near.map((station) => [uses(station), station]).sort((a, b) => b[0] - a[0])[0][1]
  return nearestStation(point, stations)
}

export function nearestStation(point, stations) {
  return stations.filter(hasPosition)
    .map((station) => ({ ...station, distance: distanceKm(point, station) }))
    .sort((a, b) => a.distance - b.distance)[0] ?? null
}

export function formatDuration(minutes) {
  return [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ') || '0 min'
}

export const formatMinutes = (minutes) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
export const runningDays = (offDay) => (offDay === null ? 'Runs every day' : `Every day except ${weekdays[offDay]}`)
