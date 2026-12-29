// Puts whole journeys together. No database access, so the rules are easy to test.
import { roadCost } from './budget'
import { distanceKm } from './explore'
import { stepCost } from './fares'
import { className, takaRange } from './format'
import { addDays } from './seasons'
import { findStart, startOptions } from './starts'
import { hasPosition } from './stays'
import { searchTrains, stationNear } from './train-search'

const DAY = 24 * 60
const CAR_SEATS = 4
const CAR_KM_PER_HOUR = 35 // a careful average, with traffic and breaks
const ROAD_FACTOR = 1.3 // roads are longer than a straight line
const NEAR_TOWN_KM = 30
const LOCAL_KM = 30
const CHANGE_MINUTES = 15 // to leave a station or terminal and find the next vehicle
const CITY_CHANGE_MINUTES = 45 // to cross a city from one station or terminal to another
const MAX_DETOUR = 1.6 // a change of city must not make the way much longer than a straight line
const SIMILAR_LENGTH = 1.3 // compared with the shortest way that uses the same vehicles
const IN_TOWN_KM = 15 // a station this close belongs to the town
const DAY_BUSES = ['06:00', '22:00'] // for a bus after a change, when its hours are unknown
const NIGHTS = 2 // how many days later the second city trip may still leave

const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const clockOf = (minutes) => ((minutes % DAY) + DAY) % DAY

const point = (place) => (place && hasPosition(place) ? [place.latitude, place.longitude] : null)

function hiredCar(from, to, km) {
  return {
    from: from.name, to: to.name, mode: 'car', fare_bdt: roadCost('car', km), seats: CAR_SEATS, km: Math.round(km), estimated: true,
    duration_minutes: Math.max(10, Math.round((km / CAR_KM_PER_HOUR) * 6) * 10), toPoint: point(to),
  }
}

// The way from an arrival point that nobody has added a route for. Short ways are by local transport, with an unknown fare.
function unknownRest(from, place, km) {
  if (km > LOCAL_KM) return hiredCar({ name: from }, place, km)
  return { from, to: place.name, mode: 'local', fare_bdt: null, km: Math.max(1, Math.round(km)), toPoint: point(place) }
}

function localSteps(route, place) {
  let from = route.start_name
  return route.steps.map((step, index) => {
    const result = {
      ...step, from, to: step.to_name,
      toPoint: point(step) ?? (index === route.steps.length - 1 ? point(place) : null),
    }
    from = step.to_name
    return result
  })
}

// "via Bondor and Ambarkhana", unless the admin gave the route a name.
export function routeName({ name, steps, start_name: startName }) {
  if (name) return name
  const stops = steps.slice(0, -1).map((step) => step.to_name)
  if (!stops.length) return `via ${startName}`
  return `via ${stops.length === 1 ? stops[0] : `${stops.slice(0, -1).join(', ')} and ${stops.at(-1)}`}`
}

// The fares of all train classes together, because every train on the timetable can have several classes.
function trainFares(links) {
  const priced = links.filter((link) => link.fare_bdt != null)
  const range = (link) => [link.fare_bdt, link.fare_max_bdt ?? link.fare_bdt]
  const classes = priced.filter((link) => link.style).map((link) => `${className('train', link.style)} ${takaRange(range(link))}`)
  const lowest = priced.length ? Math.min(...priced.map((link) => range(link)[0])) : null
  const highest = priced.length ? Math.max(...priced.map((link) => range(link)[1])) : null
  return {
    fare_bdt: lowest, fare_max_bdt: highest === lowest ? null : highest,
    note: [classes.join(', '), ...links.map((link) => link.note)].filter(Boolean).join('. ') || null,
  }
}

// The main station of each town, kept as long as this list of trains.
const townStations = new WeakMap()
function stationOf(town, stations, trains) {
  if (!townStations.has(trains)) townStations.set(trains, new Map())
  const known = townStations.get(trains)
  if (!known.has(town.slug)) known.set(town.slug, stationNear(town, stations, trains))
  return known.get(town.slug)
}

// Every way from one town to another except by car: the admin's links, and trains from the timetable.
// Without a route from the hub to the place, trains go as near to the place itself as they can.
function cityLegs({ start, hub, place, links, trains, stations, date }) {
  const own = links.filter(({ town_a: a, town_b: b }) => (a === start.slug && b === hub.slug) || (a === hub.slug && b === start.slug))
  const fromLink = (link) => ({
    ...link, operator: [link.operator, className(link.mode, link.style)].filter(Boolean).join(', ') || null, from: start.name, to: hub.name, toPoint: point(hub), city: true,
    note: [link.note, link.town_a === start.slug ? link.hours_a : link.hours_b].filter(Boolean).join('. ') || null,
    ...(link.companies && { busSearch: `from=${start.slug}&to=t-${hub.slug}` }),
    departures: ((link.town_a === start.slug ? link.departures_a : link.departures_b) ?? '').split(', ').filter(Boolean).map(toMinutes),
  })
  const legs = own.filter(({ mode }) => mode !== 'train').map(fromLink)

  const trainLinks = own.filter(({ mode }) => mode === 'train').toSorted((a, b) => (a.fare_bdt ?? Infinity) - (b.fare_bdt ?? Infinity))
  const from = stationOf(start, stations, trains)
  const target = place ?? stationOf(hub, stations, trains)
  const possible = from && target && from.distance <= NEAR_TOWN_KM && (place || (from.id !== target.id && target.distance <= NEAR_TOWN_KM))
  const rides = possible
    ? searchTrains(trains, from, { ...target, stationId: place ? undefined : target.id }, date).filter(({ remaining }) => place || remaining === 0)
    : []
  // Trains can stop at different stations near a place. One journey uses one of them.
  const lastStation = ({ stops, end }) => stops[end].station
  const nearest = rides.toSorted((a, b) => Number(b.runs) - Number(a.runs) || a.remaining - b.remaining)[0]
  const to = nearest && lastStation(nearest)
  const running = rides.filter((ride) => ride.runs && lastStation(ride).id === to.id)
  if (running.length) {
    legs.push({
      from: `${from.name} station`, to: `${to.name} station`, mode: 'train', city: true,
      ...trainFares(trainLinks),
      fromPoint: point(from), toPoint: point(to), end: to,
      trains: running.toSorted((a, b) => clockOf(a.leaves) - clockOf(b.leaves)), stations: { from: from.id, to: to.id },
    })
  } else if (trainLinks.length && !rides.length) {
    legs.push(fromLink({ ...trainLinks[0], style: null, ...trainFares(trainLinks) }))
  }
  return { legs, noTrainThatDay: rides.length > 0 && !running.length }
}

// One way for each kind of vehicle: the cheapest.
const cheapestOfEach = (legs) => [...Map.groupBy(legs, ({ mode }) => mode).values()]
  .map((same) => same.toSorted((a, b) => (a.fare_bdt ?? Infinity) - (b.fare_bdt ?? Infinity))[0])

const townList = startOptions.map(([slug]) => findStart(slug))

// Whether the main station of a town is really its own, not one of a bigger town nearby.
function hasOwnStation(town, stations, trains) {
  const station = stationOf(town, stations, trains)
  if (!station || station.distance > IN_TOWN_KM) return false
  return townList.every((other) => distanceKm(other, station) >= station.distance)
}

// Whether visitors from other towns can reach this one that way at all, by the saved buses, trains and links.
export function canReach(town, mode, { links, stations, trains }) {
  if (mode === 'train' && hasOwnStation(town, stations, trains)) return true
  return links.some((link) => link.mode === mode && [link.town_a, link.town_b].includes(town.slug))
}

// The second city trip can leave on the travel day or on one of the next days.
function onwardLegs({ date, ...options }) {
  const days = Array.from({ length: NIGHTS + 1 }, (_, day) => cityLegs({ ...options, date: addDays(date, day) }).legs)
  const legs = days[0].filter(({ trains }) => !trains).map((leg) => {
    const link = options.links.find(({ id }) => id === leg.id)
    const span = leg.town_a === options.start.slug ? link.span_a : link.span_b
    // Known hours matter here, because the traveler can arrive in the evening or at night.
    if (span) return { ...leg, first_time: span[0], last_time: span[1], note: link.note }
    return leg.mode === 'bus' && !leg.departures.length ? { ...leg, first_time: DAY_BUSES[0], last_time: DAY_BUSES[1], assumed_hours: true } : leg
  })
  const byTrain = days.flatMap((list, day) => list.filter(({ trains }) => trains).map((leg) => ({ ...leg, trains: leg.trains.map((ride) => ({ ...ride, day })) })))
  if (byTrain.length) {
    const same = byTrain.filter(({ stations }) => stations.to === byTrain[0].stations.to)
    legs.push({ ...byTrain[0], trains: same.flatMap(({ trains }) => trains) })
  }
  return legs
}

// Two city trips with a change in between, for a city that nothing goes to directly.
// For each pair of vehicles, such as train and then bus, only the change that arrives first is kept, without long detours.
function joinedLegs({ start, hub, time, ...options }) {
  const whole = distanceKm(start, hub)
  const { stations, trains } = options
  const inTown = (town) => (leg) => !leg.trains || hasOwnStation(town, stations, trains)
  const pairs = townList.flatMap((via) => {
    if (via.slug === start.slug || via.slug === hub.slug) return []
    const length = distanceKm(start, via) + distanceKm(via, hub)
    if (length > whole * MAX_DETOUR) return []
    const first = cheapestOfEach(cityLegs({ start, hub: via, place: null, ...options }).legs.filter(inTown(via)))
    if (!first.length) return []
    const second = cheapestOfEach(onwardLegs({ start: via, hub, place: null, ...options }).filter(inTown(via)).filter(inTown(hub)))
    return first.flatMap((one) => second.map((two) => {
      const legs = [{ ...one, change_minutes: CITY_CHANGE_MINUTES }, two]
      return { via, legs, length, arrives: addTimes(legs, time)[1].arrives ?? Infinity }
    }))
  })
  const best = Map.groupBy(pairs, ({ legs }) => legs.map(({ mode }) => mode).join())
  return [...best.values()].map((same) => {
    const shortest = Math.min(...same.map(({ length }) => length))
    return same.filter(({ length }) => length <= shortest * SIMILAR_LENGTH)
      .sort((a, b) => (a.arrives === b.arrives ? a.length - b.length : a.arrives - b.arrives))[0]
  })
}

const isOpen = (clock, first, last) => (first <= last ? clock >= first && clock <= last : clock >= first || clock <= last)

// Adds leaves and arrives to each step, in minutes from midnight of the travel day.
// They are null after a step whose travel time is unknown.
function addTimes(steps, time) {
  let clock = time
  return steps.map((step) => {
    const timed = { ...step, leaves: null, arrives: null, wait: 0, warning: null }
    if (clock === null) return timed

    if (step.trains) {
      // The first train only runs on the chosen day, so after the last one the traveler has to start earlier.
      // Trains after a change of city can have a later day.
      const leavesAt = ({ day = 0, leaves }) => day * DAY + clockOf(leaves)
      const ride = step.trains.find((train) => leavesAt(train) >= clock) ?? step.trains.at(-1)
      timed.ride = ride
      timed.leaves = leavesAt(ride)
      timed.duration_minutes = ride.minutes
      if (timed.leaves < clock) timed.warning = 'late-train'
      else if (Math.floor(timed.leaves / DAY) > Math.floor(clock / DAY)) timed.warning = 'next-day'
    } else if (step.departures?.length) {
      const today = Math.floor(clock / DAY) * DAY
      const times = step.departures.toSorted((a, b) => a - b)
      const next = times.find((minutes) => today + minutes >= clock)
      timed.leaves = next === undefined ? today + DAY + times[0] : today + next
      if (next === undefined) timed.warning = 'next-day'
    } else {
      timed.leaves = clock + (step.every_minutes ?? 0)
      if (step.first_time && step.last_time) {
        const [first, last] = [toMinutes(step.first_time), toMinutes(step.last_time)]
        if (!isOpen(clockOf(clock), first, last)) {
          const opens = Math.floor(clock / DAY) * DAY + first
          timed.leaves = opens >= clock ? opens : opens + DAY
          timed.warning = 'closed'
        }
      }
    }
    timed.wait = Math.max(0, timed.leaves - clock)
    timed.arrives = timed.duration_minutes ? timed.leaves + timed.duration_minutes : null
    clock = timed.arrives === null ? null : timed.arrives + (step.change_minutes ?? (step.city ? CHANGE_MINUTES : 0))
    return timed
  })
}

function finish({ kind, id, name, steps, note, start }, { travelers, time }) {
  const timed = addTimes(steps, time).map((step) => ({ ...step, cost: stepCost(step, travelers) }))
  const known = timed.map(({ cost }) => cost).filter(Boolean)
  const sum = (index) => known.reduce((total, cost) => total + cost[index], 0)
  const arrives = timed.at(-1).arrives
  return {
    kind, id, name, note, steps: timed, start: timed[0].fromPoint ?? start,
    total: sum(0), highest: sum(1),
    complete: known.length === timed.length,
    estimated: timed.some((step) => step.estimated),
    leaves: timed[0].leaves, arrives,
    minutes: arrives === null ? null : arrives - timed[0].leaves,
  }
}

export const sortings = { price: 'Lowest price', time: 'Shortest travel time', changes: 'Fewest changes' }

const compare = {
  // Journeys with every fare known come first. The estimated car ride is always last.
  price: (a, b) => Number(a.kind === 'car') - Number(b.kind === 'car') || Number(b.complete) - Number(a.complete) || a.total - b.total,
  time: (a, b) => (a.minutes ?? Infinity) - (b.minutes ?? Infinity) || compare.price(a, b),
  changes: (a, b) => a.steps.length - b.steps.length || compare.price(a, b),
}

// Only marks a journey when there is another one to compare it with.
function addBadges(journeys) {
  const mark = (list, value, badge) => {
    if (list.length < 2) return
    const best = Math.min(...list.map(value))
    list.filter((journey) => value(journey) === best).slice(0, 1).forEach((journey) => journey.badges.push(badge))
  }
  journeys.forEach((journey) => { journey.badges = [] })
  mark(journeys.filter(({ complete }) => complete), ({ total }) => total, 'Cheapest')
  mark(journeys.filter(({ minutes }) => minutes !== null), ({ minutes }) => minutes, 'Fastest')
}

// start: a town. place: a destination. homeTown: the slug of the main town of its district. time: earliest start, in minutes.
// routes: the ways the admin added from a city to this place. carKm: the road from start to place, when known.
export function planJourneys({ start, place, homeTown, links, routes, trains, stations, date, time, travelers, carKm, sort = 'price' }) {
  const usable = routes.filter(({ steps }) => steps.length)
  const hubs = [...new Set(usable.length ? usable.map(({ town }) => town) : [homeTown])].map(findStart)
  const journeys = []
  const add = (journey) => journeys.push(finish({ start: point(start), ...journey }, { travelers, time }))
  let noTrainThatDay = false

  for (const hub of hubs) {
    const local = usable.filter(({ town }) => town === hub.slug)
    if (hub.slug === start.slug) {
      for (const route of local) {
        add({ kind: 'local', id: `local-${route.id}`, name: route.name || route.steps.length > 1 ? `From ${route.start_name}, ${routeName(route)}` : `From ${route.start_name}, direct`, steps: localSteps(route, place), note: route.note, start: point(route) ?? point(start) })
      }
      continue
    }
    const city = cityLegs({ start, hub, place: local.length ? null : place, links, trains, stations, date })
    noTrainThatDay ||= city.noTrainThatDay
    // A train that only goes part of the way does not reach the city.
    const reached = city.legs.some(({ end }) => !end || distanceKm(end, hub) <= NEAR_TOWN_KM)
    const ways = [
      ...city.legs.map((leg) => ({ legs: [leg] })),
      ...(reached ? [] : joinedLegs({ start, hub, links, trains, stations, date, time })),
    ]
    ways.forEach(({ via, legs }) => {
      const leg = legs.at(-1) // the one that arrives in the hub
      const before = legs.slice(0, -1)
      const kind = legs[0].mode
      const id = `${hub.slug}-${via ? `${kind}${legs[0].id ?? ''}-${via.slug}-` : ''}${leg.mode}${leg.id ?? ''}`
      const company = `${via ? `via ${via.name}, then ${leg.mode} ` : ''}${leg.operator ? `(${leg.operator}) ` : ''}`
      const onward = local.filter(({ arrive_by: mode }) => mode === leg.mode)
      for (const route of onward) {
        // The arrival point is more exact than the middle of the city.
        const first = { ...leg, toPoint: leg.end ? leg.toPoint : point(route) ?? leg.toPoint }
        add({ kind, id: `${id}-${route.id}`, name: company + (via ? routeName(route).replace(/^Via /, 'via ') : routeName(route)), steps: [...before, first, ...localSteps(route, place)], note: route.note })
      }
      if (!onward.length) {
        const rest = unknownRest(leg.to, place, distanceKm(leg.end ?? hub, place) * ROAD_FACTOR)
        add({ kind, id: `${id}-rest`, name: `${company}via ${leg.to}`, steps: [...before, leg, rest] })
      }
    })
  }
  // Listings that go from the start to the place itself. The sample ones have invented fares.
  place.transport_options
    ?.filter(({ is_active: active, status, operator, origin }) => active && status !== 'cancelled' && !operator.startsWith('Sample ') && origin.trim().toLowerCase() === start.name.toLowerCase())
    .forEach((option) => add({
      kind: option.mode, id: `direct-${option.id}`, name: `(${option.operator}) all the way`,
      steps: [{
        mode: option.mode, operator: [option.operator, className(option.mode, option.style)].filter(Boolean).join(', '), from: start.name, to: place.name, toPoint: point(place),
        fare_bdt: option.fare_bdt, duration_minutes: option.duration_minutes, departures: option.departure_time ? [toMinutes(option.departure_time)] : [],
      }],
    }))
  add({ kind: 'car', id: 'car', name: 'all the way', steps: [hiredCar(start, place, carKm ?? distanceKm(start, place) * ROAD_FACTOR)] })

  journeys.sort(compare[sort])
  addBadges(journeys)
  return { journeys, noTrainThatDay }
}
