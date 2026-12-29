import 'server-only'
import { cache } from 'react'
import { getDestinations } from './destinations'
import { findStart } from './starts'
import { createClient } from './supabase/server'
import { defaultTrip } from './trip-options'
import { sortItems } from './trip-plan'

// The database only returns trips of the logged-in user.
export async function getTrips() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('itineraries').select('id, title, start_date, days, travelers, items:itinerary_items (count)')
    .order('created_at', { ascending: false })
  if (error) throw new Error(`Could not load trips: ${error.message}`)
  return data.map(({ items, ...trip }) => ({ ...trip, placeCount: items[0].count }))
}

// `start` is the place where the trip begins and ends.
// Each item gets its `place`, or null when the place is no longer published.
export function withPlaces(trip, destinations) {
  const items = sortItems(trip.items)
    .map((item) => ({ ...item, place: destinations.find((place) => place.id === item.destination_id) ?? null }))
  // Trips have no travel style before 18_precise_budgets.sql has run.
  // Plans attached before 25_rich_plans.sql have no schedule.
  return { ...trip, travel_style: trip.travel_style ?? defaultTrip.travel_style, items, entries: trip.entries ?? [], start: findStart(trip.start_point) }
}

const MISSING_TABLE = 'PGRST205' // supabase/25_rich_plans.sql has not run yet

// canSchedule: whether the trip can have a schedule and its own prices.
export const getTrip = cache(async (id) => {
  if (!/^\d{1,15}$/.test(id)) return null
  const supabase = await createClient()
  const [{ data: trip, error }, { data: entries, error: entryError }, destinations] = await Promise.all([
    supabase.from('itineraries')
      .select('*, items:itinerary_items (id, day_number, position, note, destination_id)').eq('id', id).maybeSingle(),
    supabase.from('itinerary_entries').select('*').eq('itinerary_id', id),
    getDestinations(),
  ])
  if (error) throw new Error(`Could not load the trip: ${error.message}`)
  if (entryError && entryError.code !== MISSING_TABLE) throw new Error(`Could not load the schedule: ${entryError.message}`)
  return trip && withPlaces({ ...trip, entries: entries ?? [], canSchedule: !entryError }, destinations)
})

const TOKEN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const MISSING_FUNCTION = 'PGRST202' // supabase/14_share_trips.sql has not run yet

// A trip that its owner shares, for anyone who has the link. Null when the link is wrong or switched off.
export const getSharedTrip = cache(async (token) => {
  if (!TOKEN.test(token)) return null
  const supabase = await createClient()
  const [{ data: trip, error }, destinations] = await Promise.all([supabase.rpc('shared_trip', { token }), getDestinations()])
  if (error && error.code !== MISSING_FUNCTION) throw new Error(`Could not load the shared trip: ${error.message}`)
  return trip ? withPlaces(trip, destinations) : null
})

// The places that can still be visited, in travel order.
export const placedStops = (trip) => trip.items
  .filter((item) => item.place)
  .map(({ id, day_number: day, position, place }) => ({ id, day, position, place }))
