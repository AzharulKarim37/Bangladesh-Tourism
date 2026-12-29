import 'server-only'
import { accommodationTypes, formatDay, transportModes } from './format'
import { needsRefund, payStage } from './payments'
import { bookingNumber } from './rooms'
import { createClient } from './supabase/server'

const LIMIT = 100
// Without supabase/28_hotel_desk.sql there are no extras, and without 27_hotel_payments.sql no payments either.
export const bookingParts = ['payments:booking_payments (*), extras:booking_extras (*), ', 'payments:booking_payments (*), ', '']
const NOT_READY = ['PGRST200', 'PGRST205']

// Runs a request with as many of these parts as the database has.
export async function withParts(request) {
  let result
  for (const parts of bookingParts) {
    result = await request(parts)
    if (!NOT_READY.includes(result.error?.code)) break
  }
  return result
}
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

const shared = '*, customer:profiles (name)'
const place = 'destination:destinations (name, slug)'

function describeStay({ accommodation, ...booking }) {
  return {
    ...booking,
    kind: 'stay',
    title: accommodation ? `${accommodationTypes[accommodation.type]}: ${accommodation.name}` : 'A place that is no longer listed',
    destination: accommodation?.destination,
    date: booking.check_in,
    // Room bookings of partner hotels have these. night_prices is for one room.
    number: booking.room_id && bookingNumber(booking.id),
    room: booking.room_name,
    details: `${formatDay(booking.check_in)} to ${formatDay(booking.check_out)}, ${plural(booking.rooms, 'room')}, ${plural(booking.guests, 'guest')}`,
  }
}

function describeTransport({ transport, ...booking }) {
  return {
    ...booking,
    kind: 'transport',
    title: transport ? `${transportModes[transport.mode]}: ${transport.operator}, from ${transport.origin}` : 'Transport that is no longer listed',
    destination: transport?.destination,
    date: booking.travel_date,
    details: [
      formatDay(booking.travel_date),
      transport?.departure_time && `departs ${transport.departure_time.slice(0, 5)}`,
      plural(booking.seats, 'seat'),
    ].filter(Boolean).join(', '),
  }
}

// Hotel and transport bookings together, newest first.
// Admins can read everyone's bookings, so pages for one user must pass userId.
export async function getBookings({ userId, status }) {
  const supabase = await createClient()
  const load = async (table, columns) => {
    const request = (extra) => {
      let query = supabase.from(table).select(`${shared}, ${extra}${columns}`).order('created_at', { ascending: false }).limit(LIMIT)
      if (userId) query = query.eq('user_id', userId)
      if (status) query = query.eq('status', status)
      return query
    }
    const { data, error } = await (table === 'accommodation_bookings' ? withParts(request) : request(''))
    if (error) throw new Error(`Could not load bookings: ${error.message}`)
    return data
  }
  const [stays, transport] = await Promise.all([
    load('accommodation_bookings', `accommodation:accommodations (id, name, type, ${place})`),
    load('transport_bookings', `transport:transport_options (mode, operator, origin, departure_time, ${place})`),
  ])
  return [...stays.map(describeStay), ...transport.map(describeTransport)]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

// One room booking of this user, or null. Admins get every booking.
export async function getRoomBooking(id, user) {
  if (!/^\d{1,15}$/.test(id)) return null
  const supabase = await createClient()
  const { data, error } = await withParts((parts) => {
    const query = supabase.from('accommodation_bookings')
      .select(`*, ${parts}accommodation:accommodations (id, name, type, phone, address, check_in_time, check_out_time, house_rules, ${place})`)
      .eq('id', id).not('room_id', 'is', null)
    return (user.role === 'admin' ? query : query.eq('user_id', user.id)).maybeSingle()
  })
  if (error) throw new Error(`Could not load the booking: ${error.message}`)
  return data && { ...describeStay(data), accommodation: data.accommodation }
}

// This user's current and coming room bookings at one hotel, the next one first.
export async function getStaysAt(stayId, userId, today) {
  const supabase = await createClient()
  const { data, error } = await withParts((parts) => supabase.from('accommodation_bookings')
    .select(`*, ${parts}accommodation:accommodations (id, name, type, ${place})`)
    .eq('user_id', userId).eq('accommodation_id', stayId).not('room_id', 'is', null)
    .in('status', ['pending', 'confirmed']).gte('check_out', today).order('check_in').limit(50))
  if (error) throw new Error(`Could not load your bookings: ${error.message}`)
  // Bookings an admin made at the desk belong to the guest, not to the admin.
  return data.filter((booking) => !booking.walk_in && !booking.checked_out_at && !booking.no_show_at && payStage(booking) !== 'lapsed').map(describeStay)
}

// Where a hotel receives payments.
export async function getAccounts(stayId) {
  const supabase = await createClient()
  const { data, error } = await supabase.from('stay_accounts').select('*').eq('accommodation_id', stayId).order('method')
  if (NOT_READY.includes(error?.code)) return null
  if (error) throw new Error(`Could not load the payment accounts: ${error.message}`)
  return data
}

// For admins: payments that guests sent and nobody checked yet.
export async function countPaymentsToCheck() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('booking_payments').select('id').eq('status', 'sent').limit(500)
  if (NOT_READY.includes(error?.code)) return 0
  if (error) throw new Error(`Could not count the payments: ${error.message}`)
  return data.length
}

// For admins: bookings whose payment still has to be returned.
export async function countRefunds() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('accommodation_bookings').select('*, payments:booking_payments (*)')
    .or('status.in.(cancelled,rejected),no_show_at.not.is.null').is('refunded_at', null).limit(500)
  if (['42703', ...NOT_READY].includes(error?.code)) return 0
  if (error) throw new Error(`Could not count the refunds: ${error.message}`)
  return data.filter(needsRefund).length
}
