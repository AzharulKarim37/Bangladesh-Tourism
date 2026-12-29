import { z } from 'zod'
import { accommodationTypes, cityModes, divisions, stepModes, transportModes, transportStatuses, travelStyles } from './format'
import { onlineMethods } from './payments'
import { parseNumbers, roomKinds } from './rooms'
import { ruleKinds } from './seasons'
import { isStart } from './starts'

// HTML forms send every value as text, and an empty field as ''.
const text = (max) => z.string('Required').trim().min(1, 'Required').max(max, `Use at most ${max} characters`)
const optionalText = (max) => z.string().trim().max(max, `Use at most ${max} characters`).transform((value) => value || null)
const number = (schema) => z.string('Required').trim().min(1, 'Required').transform(Number).pipe(schema)
const optionalNumber = (schema) => z.string().trim().transform((value) => (value ? Number(value) : null)).pipe(schema.nullable())
const checkbox = z.string().optional().transform(Boolean)
const choice = (options) => z.enum(Object.keys(options), 'Choose an option')
const optionalStyle = z.union([z.literal('').transform(() => null), choice(travelStyles)])
const optionalDate = z.union([z.literal('').transform(() => null), z.iso.date('Enter a valid date')])
const website = z.string().trim().max(300, 'Use at most 300 characters')
  .regex(/^(https?:\/\/\S+)?$/, 'Start with https://').transform((value) => value || null)
const money = z.number('Enter a whole number').int('Enter a whole number').min(0, 'Cannot be negative').max(10000000, 'Too high')
const roomPrice = z.number('Enter a whole number').int('Enter a whole number').min(1, 'Must be at least 1').max(1000000, 'Too high')
const minutes = z.number('Enter a whole number').int('Enter a whole number').min(1, 'Must be at least 1').max(10000, 'Too high')
const optionalTime = z.string().trim().regex(/^(\d{2}:\d{2}(:\d{2})?)?$/, 'Enter a time').transform((value) => value || null)
// Times such as "8:00, 21:30", stored in order as "08:00, 21:30".
const departures = z.string().trim().regex(/^(([01]?\d|2[0-3]):[0-5]\d(\s*,\s*|$))*$/, 'Use times such as 08:00, 21:30')
  .transform((value) => [...new Set(value.split(',').map((time) => time.trim().padStart(5, '0')).filter((time) => time.includes(':')))].sort())
  .pipe(z.array(z.string()).max(48, 'Use at most 48 times')).transform((times) => times.join(', ') || null)
const fares = { fare_bdt: optionalNumber(money), fare_max_bdt: optionalNumber(money) }
const highestAfter = (low, high = `${low}_max`) => [
  (value) => value[high] === null || (value[low] !== null && value[high] >= value[low]),
  { message: 'Must be at least the lowest fare', path: [high] },
]
const fareOrder = highestAfter('fare_bdt', 'fare_max_bdt')
const town = z.string().refine(isStart, 'Choose a town')
const latitude = z.number('Enter a number').min(20, 'Bangladesh lies between 20 and 27').max(27, 'Bangladesh lies between 20 and 27')
const longitude = z.number('Enter a number').min(88, 'Bangladesh lies between 88 and 93').max(93, 'Bangladesh lies between 88 and 93')

// For records that may have a position on the map.
const withPosition = (fields) => z.object({ ...fields, latitude: optionalNumber(latitude), longitude: optionalNumber(longitude) })
  .refine((value) => (value.latitude === null) === (value.longitude === null), {
    message: 'Enter both latitude and longitude, or neither', path: ['latitude'],
  })

export const idSchema = z.coerce.number().int().positive()

export const destinationSchema = z.object({
  name: text(120),
  category_id: z.coerce.number('Choose a category').int().positive('Choose a category'),
  division: choice(divisions),
  district: text(60),
  summary: text(300),
  description: text(10000),
  why_visit: optionalText(2000),
  visiting_tips: optionalText(5000),
  famous_food: optionalText(2000),
  history: optionalText(6000),
  legend: optionalText(2000),
  fun_facts: optionalText(2000),
  story_sources: optionalText(2000),
  best_season: text(60),
  latitude: number(latitude),
  longitude: number(longitude),
  food_min_bdt: number(money),
  food_max_bdt: number(money),
  local_min_bdt: number(money),
  local_max_bdt: number(money),
  room_min_bdt: number(money),
  room_max_bdt: number(money),
  prices_checked_on: optionalDate,
  is_published: checkbox,
  tags: z.string().transform((value) => [
    ...new Set(value.toLowerCase().split(',').map((tag) => tag.trim()).filter(Boolean)),
  ]).pipe(z.array(z.string().max(40, 'Use at most 40 characters per interest')).max(15, 'Use at most 15 interests')),
}).refine((value) => value.food_max_bdt >= value.food_min_bdt, { message: 'Must be at least the lowest cost', path: ['food_max_bdt'] })
  .refine((value) => value.local_max_bdt >= value.local_min_bdt, { message: 'Must be at least the lowest cost', path: ['local_max_bdt'] })
  .refine((value) => value.room_max_bdt >= value.room_min_bdt, { message: 'Must be at least the cheapest price', path: ['room_max_bdt'] })
  .transform((value) => ({
    ...value, daily_cost_bdt: value.food_min_bdt + value.local_min_bdt, daily_cost_max_bdt: value.food_max_bdt + value.local_max_bdt,
  }))

// Simple tables that share one save action and one delete action.
export const recordSchemas = {
  attractions: withPosition({
    name: text(120), description: optionalText(1000), famous_food: optionalText(2000), opening_hours: optionalText(160), entry_fee: optionalText(160),
  }),
  accommodations: withPosition({
    name: text(120),
    type: choice(accommodationTypes),
    stars: optionalNumber(z.number().int().min(1).max(5)),
    address: optionalText(255),
    phone: optionalText(30),
    website,
    description: optionalText(1000),
    price_per_night_bdt: number(money),
    checked_on: optionalDate,
    is_active: checkbox,
  }),
  stay_accounts: z.object({
    method: z.enum(onlineMethods.map(([key]) => key), 'Choose a method'),
    account: text(200).min(5, 'Enter the whole number'),
    holder: optionalText(120),
  }),
  stay_rooms: z.object({
    name: text(120),
    beds: optionalText(120),
    kind: z.enum(['', ...Object.keys(roomKinds)]).transform((value) => value || null),
    has_ac: z.enum(['', 'true', 'false']).transform((value) => (value ? value === 'true' : null)),
    max_guests: number(z.number('Enter a whole number').int('Enter a whole number').min(1, 'Must be at least 1').max(20, 'Must be at most 20')),
    numbers: z.string().max(5000, 'This is too long').transform(parseNumbers),
    total_rooms: optionalNumber(z.number('Enter a whole number').int('Enter a whole number').min(1, 'Must be at least 1').max(500, 'Must be at most 500')),
    price_bdt: number(roomPrice),
    weekend_price_bdt: optionalNumber(roomPrice),
    facilities: optionalText(1000),
    description: optionalText(1000),
    is_active: checkbox,
  }).refine(({ numbers, total_rooms: total }) => numbers.length || total, { path: ['total_rooms'], message: 'Enter the room numbers, or how many rooms there are' })
    // With numbers, they decide how many rooms there are.
    .transform((room) => (room.numbers.length ? { ...room, total_rooms: room.numbers.length } : room)),
  transport_options: z.object({
    mode: choice(transportModes),
    operator: text(120),
    origin: text(80),
    departure_time: optionalTime,
    duration_minutes: optionalNumber(minutes),
    style: optionalStyle,
    fare_bdt: number(money),
    checked_on: optionalDate,
    status: choice(transportStatuses),
    status_note: optionalText(255),
    is_active: checkbox,
  }).transform((value) => ({ ...value, status_updated_at: new Date().toISOString() })),
  city_links: z.object({
    town_a: town,
    town_b: town,
    mode: choice(cityModes),
    operator: optionalText(120),
    style: optionalStyle,
    ...fares,
    checked_on: optionalDate,
    duration_minutes: optionalNumber(minutes),
    departures_a: departures,
    departures_b: departures,
    note: optionalText(255),
    is_active: checkbox,
  }).refine(...fareOrder).refine((value) => value.town_a !== value.town_b, { message: 'Choose two different towns', path: ['town_b'] }),
  bus_routes: z.object({ town_a: town, town_b: town, duration_minutes: optionalNumber(minutes), is_active: checkbox })
    .refine((value) => value.town_a !== value.town_b, { message: 'Choose two different towns', path: ['town_b'] }),
  bus_services: z.object({
    company: text(120),
    nonac_fare: optionalNumber(money),
    nonac_fare_max: optionalNumber(money),
    ac_fare: optionalNumber(money),
    ac_fare_max: optionalNumber(money),
    first_a: optionalTime,
    last_a: optionalTime,
    first_b: optionalTime,
    last_b: optionalTime,
    counters: optionalText(500),
    website,
    status: choice(transportStatuses),
    status_note: optionalText(255),
    checked_on: optionalDate,
    needs_check: checkbox,
    is_active: checkbox,
  }).refine(...highestAfter('nonac_fare')).refine(...highestAfter('ac_fare'))
    .refine((value) => !value.last_a || value.first_a, { message: 'Enter the first bus', path: ['first_a'] })
    .refine((value) => !value.last_b || value.first_b, { message: 'Enter the first bus', path: ['first_b'] }),
  local_routes: withPosition({
    name: optionalText(80), town, arrive_by: choice(cityModes), start_name: text(120), note: optionalText(255), is_active: checkbox,
  }),
  local_steps: withPosition({
    to_name: text(120),
    mode: choice(stepModes).refine((mode) => !['train', 'flight', 'launch'].includes(mode), 'Choose an option'),
    ...fares,
    seats: optionalNumber(z.number('Enter a whole number').int('Enter a whole number').min(1, 'Must be at least 1').max(100, 'Too high')),
    duration_minutes: optionalNumber(minutes),
    every_minutes: optionalNumber(minutes.max(600, 'Use at most 600')),
    first_time: optionalTime,
    last_time: optionalTime,
    note: optionalText(255),
  }).refine(...fareOrder).refine((value) => (value.first_time === null) === (value.last_time === null), { message: 'Enter both times, or neither', path: ['first_time'] }),
  place_costs: z.object({
    name: text(120),
    price_bdt: number(money),
    price_max_bdt: optionalNumber(money),
    seats: optionalNumber(z.number('Enter a whole number').int('Enter a whole number').min(1, 'Must be at least 1').max(100, 'Too high')),
    note: optionalText(255),
    checked_on: optionalDate,
    in_budget: checkbox,
  }).refine((value) => value.price_max_bdt === null || value.price_max_bdt >= value.price_bdt, { message: 'Must be at least the lowest price', path: ['price_max_bdt'] }),
  price_rules: z.object({
    name: text(60),
    destination_id: optionalNumber(z.number().int().positive()),
    kind: choice(ruleKinds),
    percent: number(z.number('Enter a whole number, such as 30 or -20').int('Enter a whole number').min(-90, 'Must be at least -90').max(300, 'Must be at most 300')),
    first_day: optionalDate,
    last_day: optionalDate,
    every_year: checkbox,
    checked_on: optionalDate,
    is_active: checkbox,
  })
    // A weekend rule has no dates.
    .transform((value) => (value.kind === 'weekend' ? { ...value, first_day: null, last_day: null, every_year: false } : value))
    .refine((value) => value.kind === 'weekend' || value.first_day, { message: 'Enter the first night', path: ['first_day'] })
    .refine((value) => value.kind === 'weekend' || value.last_day, { message: 'Enter the last night', path: ['last_day'] })
    .refine((value) => !value.first_day || !value.last_day || value.last_day >= value.first_day, { message: 'Must be after the first night', path: ['last_day'] })
    .refine((value) => !value.first_day || !value.last_day || Date.parse(value.last_day) - Date.parse(value.first_day) < 365 * 86400000, { message: 'Use less than a year', path: ['last_day'] }),
  categories: z.object({ name: text(60) }),
  travel_tips: z.object({ title: text(120), body: text(5000) }),
  emergency_contacts: z.object({ name: text(120), phone: text(30), note: optionalText(255) }),
}

// The column that points to the destination or route a record belongs to.
export const parentColumns = {
  attractions: 'destination_id', accommodations: 'destination_id', transport_options: 'destination_id', place_costs: 'destination_id',
  stay_rooms: 'accommodation_id',
  stay_accounts: 'accommodation_id',
  local_routes: 'destination_id', local_steps: 'local_route_id', bus_services: 'route_id',
}
