// The cost rules behind every budget estimate. No database access.
// All amounts are in taka. A range is [lowest, highest]. The rates are rough planning figures, used only
// where no price is listed. Prices entered by an admin come first.

import { stepCost } from './fares'
import { estimatedKm, routeLegs } from './route'
import { districtSlug } from './districts'
import { addDays, rulesForNight, totalChange } from './seasons'
import { isStart } from './starts'

// Per km, for each travel style. The non-AC bus follows the government rate of ৳2.40 per km (September 2026).
// seats: how many travelers share one ticket or vehicle.
const transportRules = {
  bus: { budget: [2.4, 3.1], standard: [4, 5.5], comfort: [5.5, 7], minimum: 100, seats: 1 },
  train: { budget: [1.7, 2], standard: [3.2, 3.9], comfort: [4, 6.5], minimum: 100, seats: 1 },
  launch: { budget: [1.5, 2.5], standard: [4, 6], comfort: [8, 12], minimum: 200, seats: 1 },
  flight: { budget: [12, 15], standard: [15, 20], comfort: [20, 28], minimum: 4000, seats: 1 },
  car: { budget: [22, 25], standard: [25, 29], comfort: [30, 36], minimum: 1500, seats: 4 },
}
const TRAVELERS_PER_ROOM = 2
const IN_TOWN_KM = 8 // closer places are reached with the daily local travel
const styleOrder = ['budget', 'standard', 'comfort']

// The other types do not follow the road, so their distance is always estimated.
const roadModes = ['bus', 'car']

const roundTo10 = (amount) => Math.round(amount / 10) * 10
const round = (range) => range.map(roundTo10)
const times = (range, factor) => range.map((amount) => amount * factor)
const add = (ranges) => ranges.reduce((total, range) => [total[0] + range[0], total[1] + range[1]], [0, 0])
// The range that covers all of these, or null when there are none.
const cover = (ranges) => (ranges.length ? [Math.min(...ranges.map(([low]) => low)), Math.max(...ranges.map(([, high]) => high))] : null)

// Each travel style takes one third of a price range: the cheapest, the middle or the best.
function styleShare([low, high], style) {
  const third = (high - low) / 3
  const index = styleOrder.indexOf(style)
  return [low + third * index, low + third * (index + 1)]
}

// The placeholder listings that came with the project have invented prices.
const isReal = (name) => !name.startsWith('Sample ')

// ---------- Where a price comes from ----------

// A cost is { range, source, checked }. source: 'checked' (an admin entered the day they checked it),
// 'listed' (entered, but without a day) or 'estimate' (from the rules in this file).
const estimate = (range) => ({ range, source: 'estimate', checked: null })
const oldest = (dates) => dates.toSorted()[0]
function listed(range, rows) {
  const dates = rows.map((row) => row.checked_on)
  return dates.every(Boolean) ? { range, source: 'checked', checked: oldest(dates) } : { range, source: 'listed', checked: null }
}

// Adds costs to one line of the budget. status is a source, or 'part' when only some prices are estimates.
function toLine(costs, factor = 1) {
  const sources = new Set(costs.map(({ source }) => source))
  const status = sources.size > 1 && sources.has('estimate') ? 'part' : ['estimate', 'listed', 'checked'].find((source) => sources.has(source)) ?? 'estimate'
  return {
    range: round(times(add(costs.map(({ range }) => range)), factor)),
    status,
    checked: status === 'checked' ? oldest(costs.map(({ checked }) => checked)) : null,
  }
}

// ---------- Fares ----------

// A rough price for one ticket on an ordinary bus, or for one car, on a road of this length.
const simpleRates = { bus: 2.75, car: 25 }
export const roadCost = (mode, km) => roundTo10(Math.max(transportRules[mode].minimum, km * simpleRates[mode]))

function estimatedFare(mode, km, { travelers, style }) {
  const { [style]: rates, minimum, seats } = transportRules[mode]
  return estimate(rates.map((rate) => Math.max(minimum, km * rate) * Math.ceil(travelers / seats)))
}

// The fares for this style. Fares without a style count for everyone, and then the style takes its share of them.
// Null when there are only fares for other styles.
function fareForStyle(rows, { travelers, style }) {
  const cost = (row) => stepCost(row, travelers)
  const own = rows.filter((row) => row.style === style)
  if (own.length) return listed(cover(own.map(cost)), own)
  const general = rows.filter((row) => !row.style)
  return general.length ? listed(styleShare(cover(general.map(cost)), style), general) : null
}

// The steps from a town to a place, or null when no complete route with fares is listed.
function localFare(routes, town, arriveBy, { travelers, style }) {
  const costs = routes
    .filter((route) => route.town === town && (!arriveBy || route.arrive_by === arriveBy))
    .map((route) => route.steps.map((step) => stepCost(step, travelers)))
    .filter((steps) => !steps.includes(null))
    .map(add)
  return costs.length ? { range: styleShare(cover(costs), style), source: 'listed', checked: null } : null
}

// What the listed fares say about traveling between a town and a place, as a list of costs, or null.
function knownFare({ town, place, mode, fares, ...group }) {
  const direct = fareForStyle(place.transport_options.filter((option) => option.is_active && option.mode === mode && isReal(option.operator)
    && option.origin.trim().toLowerCase() === town.name.toLowerCase()), group)
  if (direct) return [direct]

  // From a town to the city near the place, then by the steps from there.
  const routes = fares.routes.filter((route) => route.destination_id === place.id && route.steps.length)
  if (mode !== 'car' && routes.some((route) => route.town === town.slug)) {
    const local = localFare(routes, town.slug, null, group)
    return local && [local]
  }

  const home = districtSlug(place.district)
  const hubs = new Set([...routes.map((route) => route.town), ...(isStart(home) ? [home] : [])])
  const ways = [...hubs].filter((hub) => hub !== town.slug).flatMap((hub) => {
    const links = fares.links.filter((link) => link.mode === mode && link.fare_bdt !== null
      && [link.town_a, link.town_b].includes(town.slug) && [link.town_a, link.town_b].includes(hub))
    if (!links.length) return []
    const city = fares.town(hub)
    const lastKm = estimatedKm(city, place)
    const last = localFare(routes, hub, mode, group) ?? (lastKm > IN_TOWN_KM ? estimatedFare('bus', lastKm, group) : null)
    return [[fareForStyle(links, group) ?? estimatedFare(mode, estimatedKm(town, city), group), last].filter(Boolean)]
  })
  // With more than one city to change in, people take the cheapest way.
  const price = (way) => add(way.map(({ range }) => range))[0]
  return ways.toSorted((a, b) => price(a) - price(b))[0] ?? null
}

function legFare({ from, to, km }, start, options) {
  // Only the first and the last leg touch the town where the trip starts.
  const place = from === start ? to : from
  const known = (from === start || to === start) && place !== start
    ? knownFare({ ...options, town: start, place })
    : null
  return known ?? [estimatedFare(options.mode, km, options)]
}

// ---------- Rooms, food and entry fees ----------

// Usual prices of a place. They count as checked once an admin enters the day.
const placePrice = (place, range) => (place.prices_checked_on
  ? { range, source: 'checked', checked: place.prices_checked_on }
  : estimate(range))

// The price of one room for one night. Without a type, it covers every kind of place to stay.
function roomPrice(place, type, style) {
  const { room_min_bdt: low, room_max_bdt: high } = place
  const middle = (low + high) / 2
  // Guest houses cost the lower half of the usual prices there, and resorts the upper half.
  const usual = { guest_house: [low, middle], resort: [middle, high] }[type] ?? [low, high]
  const share = styleShare(usual, style)

  // A listed hotel counts for the style that its price belongs to.
  const stays = place.accommodations.filter((stay) => stay.is_active && stay.price_per_night_bdt > 0 && isReal(stay.name) && (!type || stay.type === type)
    && (style === 'budget' || stay.price_per_night_bdt >= share[0]) && (style === 'comfort' || stay.price_per_night_bdt <= share[1]))
  return stays.length
    ? listed(cover(stays.map(({ price_per_night_bdt: price }) => [price, price])), stays)
    : placePrice(place, share)
}

// A room for one night, as its ordinary price and what the season and the weekend add to it.
function nightCosts(place, type, style, rules) {
  const price = roomPrice(place, type, style)
  if (!rules.length) return [price]
  const extra = times(price.range, totalChange(rules) / 100)
  const change = rules.every((rule) => rule.checked_on)
    ? { range: extra, source: 'checked', checked: oldest(rules.map((rule) => rule.checked_on)) }
    : estimate(extra)
  return [price, change]
}

// Entry fees and activities, paid once at each place. missing: the places without any listed.
function feesLine(places, costs, travelers) {
  const visited = [...new Map(places.map((place) => [place.id, place])).values()]
  const rows = costs.filter((cost) => cost.in_budget && visited.some(({ id }) => id === cost.destination_id))
  return {
    ...toLine(rows.map((row) => listed(stepCost({ fare_bdt: row.price_bdt, fare_max_bdt: row.price_max_bdt, seats: row.seats }, travelers), [row]))),
    names: rows.map(({ name }) => name),
    missing: visited.filter(({ id }) => !costs.some((cost) => cost.destination_id === id)).map(({ name }) => name),
  }
}

// Places for each day. An empty day is spent at the last place visited, or at the first place of the trip.
function placesByDay(stops, days) {
  let current = [stops[0].place]
  return Array.from({ length: days }, (_, index) => {
    const planned = stops.filter((stop) => stop.day === index + 1).map((stop) => stop.place)
    if (planned.length) current = planned
    const today = current
    current = [today.at(-1)]
    return today
  })
}

// start: where the trip begins and ends. stops: [{ day, place }] in travel order. Returns null when there are none.
// roadKm(from, to) gives real road distances. Without it they are estimated.
// fares: from getFares(). accommodationType: null covers every type.
// startDate: "2027-01-31", or null for ordinary prices without season and weekend.
export function estimateBudget({ start, stops, days, travelers, transportMode, accommodationType = null, travelStyle: style, startDate = null, roadKm, fares }) {
  if (!stops.length) return null
  const daily = placesByDay(stops, days)
  const rooms = Math.ceil(travelers / TRAVELERS_PER_ROOM)
  const nights = days - 1
  const nightPlaces = daily.slice(0, nights).map((places) => places.at(-1))
  const nightRules = nightPlaces.map((place, index) => (startDate ? rulesForNight(fares.rules, place.id, addDays(startDate, index)) : []))

  const distance = roadKm && roadModes.includes(transportMode) ? roadKm : estimatedKm
  const legs = routeLegs(start, stops.map((stop) => stop.place), distance).filter((leg) => leg.km > 1)

  // A day at several places costs their average.
  const perDay = (low, high) => toLine(daily.flatMap((places) => places.map((place) => {
    const cost = placePrice(place, styleShare([place[low], place[high]], style))
    return { ...cost, range: times(cost.range, 1 / places.length) }
  })), travelers)

  const lines = {
    transport: toLine(legs.flatMap((leg) => legFare(leg, start, { mode: transportMode, travelers, style, fares }))),
    rooms: toLine(nightPlaces.flatMap((place, index) => nightCosts(place, accommodationType, style, nightRules[index])), rooms),
    food: perDay('food_min_bdt', 'food_max_bdt'),
    local: perDay('local_min_bdt', 'local_max_bdt'),
    fees: feesLine(stops.map((stop) => stop.place), fares.costs, travelers),
  }
  const total = add(Object.values(lines).map(({ range }) => range))

  return {
    lines, total,
    perPerson: round(times(total, 1 / travelers)),
    // Each season or weekend that changes the room price, and for how many nights.
    changes: [...new Set(nightRules.flat())].map((rule) => ({ rule, nights: nightRules.filter((list) => list.includes(rule)).length })),
    canChange: fares.rules.length > 0,
    rooms, nights, distance: Math.round(legs.reduce((sum, leg) => sum + leg.km, 0)),
  }
}

// What a budget says about food, local travel and entry fees together.
export const spending = ({ lines }) => add([lines.food.range, lines.local.range, lines.fees.range])

// True when a trip with this total can be made for an amount between min and max. Either may be null.
export const fitsBudget = ([lowest, highest], { min, max }) => (max === null || lowest <= max) && (min === null || highest >= min)

// Before 18_precise_budgets.sql has run, or when a place has no separate prices: the same split as in that file.
export function splitDailyCost({ daily_cost_bdt: low, daily_cost_max_bdt: high }) {
  const [from, to] = low === high ? [low * 0.75, low * 1.25] : [low, high]
  return {
    food_min_bdt: roundTo10(from * 0.6), food_max_bdt: roundTo10(to * 0.6),
    local_min_bdt: roundTo10(from * 0.4), local_max_bdt: roundTo10(to * 0.4),
  }
}

// Replaces the lines of an estimate for which the planner entered a price. own: { rooms: 6000 }, or null.
export function withOwnCosts(budget, own, travelers) {
  if (!budget || !own || Object.keys(own).length === 0) return budget
  const lines = { ...budget.lines }
  for (const [key, amount] of Object.entries(own)) lines[key] = { range: [amount, amount], status: 'own', checked: null }
  const total = add(Object.values(lines).map(({ range }) => range))
  const visible = Object.entries(lines).filter(([key, line]) => key !== 'rooms' || budget.nights > 0 || line.status === 'own')
  return {
    ...budget, lines, total,
    perPerson: round(times(total, 1 / travelers)),
    fixed: visible.every(([, line]) => line.status === 'own'), // Nothing in it is an estimate.
  }
}
