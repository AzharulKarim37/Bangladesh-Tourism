import 'server-only'
import { cache } from 'react'
import { withParts } from './bookings'
import { createClient } from './supabase/server'

// supabase/26_partner_hotels.sql has not run yet: an unknown column, relation or function.
const NOT_READY = ['42703', 'PGRST200', 'PGRST202', 'PGRST205']

const columns = `*, destination:destinations!inner (id, name, slug, is_published, latitude, longitude, category:categories (slug)),
  rooms:stay_rooms (*), photos:stay_photos (*)`

async function load(narrow) {
  const supabase = await createClient()
  const { data, error } = await narrow(
    supabase.from('accommodations').select(columns).eq('is_partner', true).order('name')
      .order('price_bdt', { referencedTable: 'stay_rooms' }).order('id', { referencedTable: 'stay_photos' }),
  )
  if (error && NOT_READY.includes(error.code)) return null
  if (error) throw new Error(`Could not load the partner hotels: ${error.message}`)
  return data
}

const visible = (query) => query.eq('is_active', true).eq('destination.is_published', true)
// Visitors only see rooms that can be booked, and hotels that have one.
const bookable = (stays) => stays && stays
  .map((stay) => ({ ...stay, rooms: stay.rooms.filter((room) => room.is_active) })).filter((stay) => stay.rooms.length > 0)

// The hotels that visitors can book on this website. Null before the SQL file has run.
export const getPartners = cache(async () => bookable(await load(visible)))

export async function getPartner(id) {
  if (!/^\d{1,15}$/.test(id)) return null
  return bookable(await load((query) => visible(query).eq('id', id)))?.[0] ?? null
}

// For admins: also hidden hotels and rooms.
export const getAllPartners = () => load((query) => query)
export const getPartnerForAdmin = async (id) => (/^\d{1,15}$/.test(id) ? (await load((query) => query.eq('id', id)))?.[0] ?? null : null)

export async function getRoom(id) {
  const supabase = await createClient()
  const { data, error } = await supabase.from('stay_rooms').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(`Could not load the room: ${error.message}`)
  return data
}

// [{ room_id, day, price, free, taken }] for each night. taken: the numbers of the booked rooms, when the type of room has numbers.
// stayId: null for every hotel.
export async function getAvailability(stayId, from, to) {
  const supabase = await createClient()
  const values = { p_stay: stayId, p_from: from, p_to: to }
  const [{ data, error }, numbers] = await Promise.all([supabase.rpc('room_availability', values), supabase.rpc('room_numbers_taken', values)])
  if (error) throw new Error(`Could not load the free rooms: ${error.message}`)
  if (numbers.error && !NOT_READY.includes(numbers.error.code)) throw new Error(`Could not load the booked rooms: ${numbers.error.message}`)
  if (!numbers.data?.length) return data
  return data.map((entry) => {
    const taken = numbers.data.filter((row) => row.room_id === entry.room_id && row.from <= entry.day && row.to > entry.day).map((row) => row.number)
    return taken.length ? { ...entry, taken } : entry
  })
}

// For admins: the bookings of a hotel that end or start this month or later, except declined and cancelled ones.
export async function getHotelBookings(stayId, today) {
  const supabase = await createClient()
  const request = (columns) => supabase.from('accommodation_bookings').select(columns).eq('accommodation_id', stayId)
    .in('status', ['pending', 'confirmed']).gte('check_out', `${today.slice(0, 7)}-01`).order('check_in').order('id')
  const { data, error } = await withParts((parts) => request(`${parts}*`))
  if (error) throw new Error(`Could not load the bookings: ${error.message}`)
  return data
}

// Photos of the hotel itself first. roomId: only photos of that room.
export function stayPhotos(stay, roomId) {
  const photos = roomId ? stay.photos.filter((photo) => photo.room_id === roomId) : stay.photos.toSorted((a, b) => (a.room_id ?? 0) - (b.room_id ?? 0))
  return photos.map(({ id, url, alt_text: caption, credit }) => ({ id: `stay-${id}`, url, caption, credit, details: credit && `Photo: ${credit}` }))
}
