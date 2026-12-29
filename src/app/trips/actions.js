'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { accommodationTypes, transportModes, travelStyles } from '@/lib/format'
import { databaseError, failed, invalid, saved } from '@/lib/form-state'
import { getRoadDistances } from '@/lib/roads'
import { estimatedKm, suggestRoute, travelHours } from '@/lib/route'
import { isStart } from '@/lib/starts'
import { createClient } from '@/lib/supabase/server'
import { MAX_DAYS, MAX_TRAVELERS } from '@/lib/trip-options'
import { moveItem, nextPosition } from '@/lib/trip-plan'
import { readFoods } from '@/lib/spots'
import { costLines, entryKinds, suggestEntries } from '@/lib/trip-entries'
import { getTrip, placedStops } from '@/lib/trips'
import { requireUser } from '@/lib/user'

const idSchema = z.coerce.number().int().positive()
const wholeNumber = (max) => z.coerce.number('Enter a number').int('Enter a whole number')
  .min(1, 'Must be at least 1').max(max, `Must be at most ${max}`)

const tripSchema = z.object({
  title: z.string().trim().min(1, 'Enter a name').max(120, 'Use at most 120 characters'),
  start_date: z.union([z.literal('').transform(() => null), z.iso.date('Enter a valid date')]),
  start_point: z.string().refine(isStart, 'Choose a town'),
  days: wholeNumber(MAX_DAYS),
  travelers: wholeNumber(MAX_TRAVELERS),
  transport_mode: z.enum(Object.keys(transportModes), 'Choose an option'),
  accommodation_type: z.enum(Object.keys(accommodationTypes), 'Choose an option'),
  travel_style: z.enum(Object.keys(travelStyles), 'Choose an option'),
})

// Every query below only reaches the user's own trips. The database enforces that.
async function userClient() {
  await requireUser('/trips')
  return createClient()
}

const refreshTrips = () => revalidatePath('/trips', 'layout')

// destinationId is optional: the first place of the new trip.
export async function createTrip(destinationId, previousState, formData) {
  const supabase = await userClient()
  const result = tripSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  const { data: trip, error } = await supabase.from('itineraries').insert(result.data).select('id').single()
  if (error) return failed(formData, { error: databaseError(error) })
  if (destinationId !== null) {
    const { error: itemError } = await supabase.from('itinerary_items')
      .insert({ itinerary_id: trip.id, destination_id: idSchema.parse(destinationId), day_number: 1, position: 1 })
    // The trip itself is saved, and the place can be added on the next page.
    if (itemError) console.error('Trip item error:', itemError)
  }
  refreshTrips()
  redirect(`/trips/${trip.id}`)
}

export async function updateTrip(id, previousState, formData) {
  const supabase = await userClient()
  const tripId = idSchema.parse(id)
  const result = tripSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  // Places on days that no longer exist move to the last day.
  const { days } = result.data
  const { error: itemError } = await supabase.from('itinerary_items')
    .update({ day_number: days }).eq('itinerary_id', tripId).gt('day_number', days)
  if (itemError) return failed(formData, { error: databaseError(itemError) })
  const { error: entryError } = await supabase.from('itinerary_entries')
    .update({ day_number: days }).eq('itinerary_id', tripId).gt('day_number', days)
  if (entryError && entryError.code !== 'PGRST205') return failed(formData, { error: databaseError(entryError) }) // No schedules before 25_rich_plans.sql
  const { error } = await supabase.from('itineraries').update(result.data).eq('id', tripId).select('id').single()
  if (error) return failed(formData, { error: databaseError(error) })
  refreshTrips()
  return saved()
}

export async function deleteTrip(id) {
  const supabase = await userClient()
  const { error } = await supabase.from('itineraries').delete().eq('id', idSchema.parse(id))
  if (error) return { error: databaseError(error) }
  refreshTrips()
  redirect('/trips')
}

// The token is random, so nobody can guess the link. A trip that is already shared keeps its link.
export async function shareTrip(id) {
  const supabase = await userClient()
  const { error } = await supabase.from('itineraries')
    .update({ share_token: crypto.randomUUID() }).eq('id', idSchema.parse(id)).is('share_token', null)
  if (error) return { error: databaseError(error) }
  refreshTrips()
  return {}
}

export async function stopSharing(id) {
  const supabase = await userClient()
  const { error } = await supabase.from('itineraries').update({ share_token: null }).eq('id', idSchema.parse(id))
  if (error) return { error: databaseError(error) }
  refreshTrips()
  return {}
}

async function loadItems(supabase, tripId) {
  const { data, error } = await supabase
    .from('itineraries').select('days, items:itinerary_items (id, day_number, position)').eq('id', tripId).single()
  if (error) throw new Error(`Could not load the trip: ${error.message}`)
  return data
}

const placeSchema = z.object({
  destination_id: z.coerce.number('Choose a place').int().positive('Choose a place'),
  day_number: z.coerce.number('Choose a day').int().min(1, 'Choose a day'),
  note: z.string().trim().max(500, 'Use at most 500 characters').transform((value) => value || null),
})

export async function addPlace(id, previousState, formData) {
  const supabase = await userClient()
  const tripId = idSchema.parse(id)
  const result = placeSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  const { days, items } = await loadItems(supabase, tripId)
  const day = Math.min(result.data.day_number, days)
  const { error } = await supabase.from('itinerary_items')
    .insert({ ...result.data, itinerary_id: tripId, day_number: day, position: nextPosition(items, day) })
  if (error) return failed(formData, { error: databaseError(error) })
  refreshTrips()
  return saved('Added.')
}

async function saveOrder(supabase, tripId, changes) {
  const results = await Promise.all(changes.map(({ id, day_number, position }) => (
    supabase.from('itinerary_items').update({ day_number, position }).eq('id', id).eq('itinerary_id', tripId)
  )))
  refreshTrips()
  const failedUpdate = results.find((result) => result.error)
  return failedUpdate ? { error: databaseError(failedUpdate.error) } : {}
}

export async function movePlace(id, itemId, direction) {
  const supabase = await userClient()
  const tripId = idSchema.parse(id)
  const { days, items } = await loadItems(supabase, tripId)
  const changes = moveItem(items, idSchema.parse(itemId), direction === 'earlier' ? 'earlier' : 'later', days)
  return saveOrder(supabase, tripId, changes)
}

// Puts the places in the suggested order. Places that are no longer available stay where they are.
export async function applySuggestedRoute(id) {
  const supabase = await userClient()
  const tripId = idSchema.parse(id)
  const trip = await getTrip(String(tripId))
  if (!trip) return { error: 'This trip no longer exists.' }
  const current = placedStops(trip)
  const roadKm = await getRoadDistances([trip.start, ...current.map((stop) => stop.place)])
  const suggestion = suggestRoute(trip.start, current, roadKm ?? estimatedKm)
  if (!suggestion) return {}
  return saveOrder(supabase, tripId, suggestion.stops.map((stop, index) => (
    { id: stop.id, day_number: current[index].day, position: current[index].position }
  )))
}

export async function removePlace(itemId) {
  const supabase = await userClient()
  const { error } = await supabase.from('itinerary_items').delete().eq('id', idSchema.parse(itemId))
  if (error) return { error: databaseError(error) }
  refreshTrips()
  return {}
}

// ---------- Schedule, details and own prices ----------

const optionalText = (max) => z.string().trim().max(max, `Use at most ${max.toLocaleString('en')} characters`).transform((value) => value || null)
const optionalAmount = z.union([
  z.literal('').transform(() => null),
  z.coerce.number('Enter a number').int('Enter a whole number').min(0, 'Must be at least 0').max(10_000_000, 'This is too high'),
])

const entrySchema = z.object({
  kind: z.enum(Object.keys(entryKinds), 'Choose an option'),
  start_time: z.union([z.literal('').transform(() => null), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:\d\d)?$/, 'Enter a valid time')]),
  title: z.string().trim().min(1, 'Enter a title').max(120, 'Use at most 120 characters'),
  details: optionalText(1000),
  cost_bdt: optionalAmount,
  link: z.union([z.literal('').transform(() => null), z.url({ protocol: /^https?$/, error: 'Enter a full link, starting with https://' }).max(500, 'Use at most 500 characters')]),
})

// entryId is null for a new entry on this day.
export async function saveEntry(id, day, entryId, previousState, formData) {
  const supabase = await userClient()
  const tripId = idSchema.parse(id)
  const result = entrySchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)
  const table = supabase.from('itinerary_entries')
  const { error } = entryId === null
    ? await table.insert({ ...result.data, itinerary_id: tripId, day_number: idSchema.max(MAX_DAYS).parse(day) })
    : await table.update(result.data).eq('id', idSchema.parse(entryId)).eq('itinerary_id', tripId).select('id').single()
  if (error) return failed(formData, { error: databaseError(error) })
  refreshTrips()
  return saved(entryId === null ? 'Added.' : 'Saved.')
}

export async function removeEntry(entryId) {
  const supabase = await userClient()
  const { error } = await supabase.from('itinerary_entries').delete().eq('id', idSchema.parse(entryId))
  if (error) return { error: databaseError(error) }
  refreshTrips()
  return {}
}

// Fills the days that have no schedule yet with ideas from the places of the trip.
export async function addSuggestions(id) {
  const supabase = await userClient()
  const tripId = idSchema.parse(id)
  const trip = await getTrip(String(tripId))
  if (!trip) return { error: 'This trip no longer exists.' }
  const placed = placedStops(trip)
  const { data: spots, error } = await supabase.from('attractions').select('id, destination_id, name, description, opening_hours, entry_fee')
    .in('destination_id', placed.map(({ place }) => place.id)).order('id')
  if (error) return { error: databaseError(error) }
  const stops = placed.map((stop) => ({
    ...stop, place: { ...stop.place, attractions: spots.filter((spot) => spot.destination_id === stop.place.id) },
  }))
  const roadKm = await getRoadDistances([trip.start, ...placed.map(({ place }) => place)])
  const entries = suggestEntries({
    start: trip.start, stops, days: trip.days, entries: trip.entries, km: roadKm ?? estimatedKm, hours: travelHours,
    foodsOf: (place) => readFoods(place.famous_food).map(({ name }) => name),
  })
  if (entries.length === 0) return { error: 'Every day has a schedule already, or the trip has no places yet.' }
  const { error: saveError } = await supabase.from('itinerary_entries').insert(entries.map((entry) => ({ ...entry, itinerary_id: tripId })))
  if (saveError) return { error: databaseError(saveError) }
  refreshTrips()
  return {}
}

async function updatePlan(id, formData, values) {
  const supabase = await userClient()
  const { error } = await supabase.from('itineraries').update(values).eq('id', idSchema.parse(id)).select('id').single()
  if (error) return failed(formData, { error: databaseError(error) })
  refreshTrips()
  return saved()
}

const detailsSchema = z.object({ plan_intro: optionalText(2000), plan_bring: optionalText(2000), plan_notes: optionalText(2000) })

export async function saveDetails(id, previousState, formData) {
  const result = detailsSchema.safeParse(Object.fromEntries(formData))
  return result.success ? updatePlan(id, formData, result.data) : invalid(formData, result.error)
}

const costsSchema = z.object({ ...Object.fromEntries(Object.keys(costLines).map((key) => [key, optionalAmount])), budget_note: optionalText(500) })

// Lines that are left empty keep their estimate.
export async function saveCosts(id, previousState, formData) {
  const result = costsSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)
  const { budget_note, ...amounts } = result.data
  const entered = Object.entries(amounts).filter(([, amount]) => amount !== null)
  return updatePlan(id, formData, { budget_note, own_costs: entered.length ? Object.fromEntries(entered) : null })
}
