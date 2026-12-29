'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { MAX_PEOPLE, today } from '@/lib/booking-rules'
import { databaseError, failed, invalid } from '@/lib/form-state'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

const idSchema = z.coerce.number().int().positive()
const wholeNumber = (max) => z.coerce.number('Enter a number').int('Enter a whole number')
  .min(1, 'Must be at least 1').max(max, `Must be at most ${max}`)
const futureDate = z.iso.date('Choose a date').refine((value) => value >= today(), 'Choose today or a later date')
const phone = z.string().trim().regex(/^\+?[0-9 -]{6,20}$/, 'Enter a valid phone number')

const transportSchema = z.object({ travel_date: futureDate, seats: wholeNumber(MAX_PEOPLE), contact_phone: phone })

export async function requestTransport(optionId, previousState, formData) {
  await requireUser('/bookings')
  const result = transportSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  const supabase = await createClient()
  const { error } = await supabase.from('transport_bookings').insert({ ...result.data, transport_option_id: idSchema.parse(optionId) })
  // Raised by the price trigger when the listing was hidden or cancelled in the meantime.
  if (error?.code === '23514') return failed(formData, { error: 'This is no longer available for these dates.' })
  if (error) return failed(formData, { error: databaseError(error) })
  revalidatePath('/', 'layout')
  redirect('/bookings?sent=1')
}

const guestSchema = z.object({
  guest_name: z.string().trim().min(1, 'Enter a name').max(120, 'Use at most 120 characters'),
  contact_phone: phone,
  guest_note: z.string().trim().max(500, 'Use at most 500 characters'),
})

const roomProblems = {
  bad_dates: 'These days can no longer be booked. Please choose other days.',
  room_gone: 'This room can no longer be booked here.',
  too_many_guests: 'This is too many guests for these rooms.',
  too_many_requests: 'You have 5 bookings that are not finished. Please pay or cancel those first.',
  no_accounts: 'This hotel does not take online payments yet, so it cannot be booked here.',
  number_taken: 'Someone just booked this room number. Please choose another room or other days.',
  number_unknown: 'This room number is no longer offered. Please choose another room.',
  numbers_missing: 'Please choose your room number again.',
  room_full: 'Someone just booked the last room. Please choose another room or other days.',
  price_changed: 'The price has just changed. Please check the new total, then book again.',
}

// stay: { roomId, checkIn, checkOut, guests, rooms, numbers, total } as the user saw them. numbers is empty for rooms without numbers. The database checks the free rooms and the price again.
export async function bookRoom(stay, previousState, formData) {
  const user = await requireUser('/bookings')
  const result = guestSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  const supabase = await createClient()
  const { error } = await supabase.rpc(stay.numbers.length ? 'book_room_numbers' : 'book_room', {
    p_room: stay.roomId, p_check_in: stay.checkIn, p_check_out: stay.checkOut, p_rooms: stay.rooms, p_guests: stay.guests, p_total: stay.total,
    p_name: result.data.guest_name, p_phone: result.data.contact_phone, p_note: result.data.guest_note,
    ...(stay.numbers.length && { p_numbers: stay.numbers.join(',') }),
  })
  revalidatePath('/', 'layout')
  if (error) return failed(formData, { error: roomProblems[error.message] ?? databaseError(error) })
  // The newest booking of this user is the one just made. Row security only shows their own, except to admins.
  const { data: booking } = await supabase.from('accommodation_bookings').select('id').eq('user_id', user.id).order('id', { ascending: false }).limit(1).maybeSingle()
  redirect(booking ? `/bookings/${booking.id}?sent=1` : '/bookings?sent=1')
}

const payProblems = {
  bad_reference: 'Enter the transaction ID, with only letters and numbers.',
  no_method: 'The hotel does not accept this method any more. Please reload the page.',
  hold_over: 'You sent this too late, and someone else has booked the room. Please contact us, so that the hotel returns your money.',
  not_payable: 'This cannot be paid now. Please reload the page.',
  already_paid: 'You have already sent this payment.',
}
const paySchema = z.object({
  reference: z.string().trim().regex(/^[A-Za-z0-9-]{6,40}$/, 'Enter the transaction ID, with only letters and numbers'),
})

// The guest sent money to the hotel and enters the transaction ID. part: 'advance' or 'rest'. method: the account they used.
export async function payBooking(bookingId, part, method, previousState, formData) {
  await requireUser('/bookings')
  const result = paySchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)
  const supabase = await createClient()
  const { error } = await supabase.rpc('pay_booking', { p_booking: idSchema.parse(bookingId), p_part: part, p_method: String(method), p_reference: result.data.reference })
  // Another booking, or another half, already uses this ID.
  if (error?.code === '23505') return failed(formData, { fields: { reference: ['This transaction ID was already used'] } })
  if (error) return failed(formData, { error: payProblems[error.message] ?? databaseError(error) })
  revalidatePath('/', 'layout')
  return {}
}

export async function cancelBooking(kind, id) {
  await requireUser('/bookings')
  const supabase = await createClient()
  const { data: cancelled, error } = await supabase.rpc('cancel_booking', { kind, booking_id: idSchema.parse(id) })
  if (error) return { error: databaseError(error) }
  revalidatePath('/', 'layout')
  return cancelled ? {} : { error: 'This booking can no longer be cancelled.' }
}

const changeProblems = {
  ...roomProblems,
  not_possible: 'This booking can no longer be changed.',
  payment_open: 'A payment for this booking is being checked, or everything is already paid.',
  already_paid_more: 'The new price is lower than what was already paid. Please ask us for help.',
}

// stay: { checkIn, checkOut, guests, rooms, numbers, total } as the user saw them.
export async function changeRoom(bookingId, stay) {
  const user = await requireUser('/bookings')
  const id = idSchema.parse(bookingId)
  const supabase = await createClient()
  const { error } = await supabase.rpc(stay.numbers.length ? 'change_room_numbers' : 'change_room', {
    p_booking: id, p_check_in: stay.checkIn, p_check_out: stay.checkOut, p_rooms: stay.rooms, p_guests: stay.guests, p_total: stay.total,
    ...(stay.numbers.length && { p_numbers: stay.numbers.join(',') }),
  })
  revalidatePath('/', 'layout')
  if (error) return { error: changeProblems[error.message] ?? databaseError(error) }
  const { data: booking } = await supabase.from('accommodation_bookings').select('user_id, walk_in, accommodation_id').eq('id', id).single()
  redirect(booking.user_id === user.id && !booking.walk_in ? `/bookings/${id}` : `/admin/partners/${booking.accommodation_id}`)
}

export async function cancelRoom(bookingId, previousState, formData) {
  await requireUser('/bookings')
  const supabase = await createClient()
  const { data: done, error } = await supabase.rpc('cancel_room', { p_booking: idSchema.parse(bookingId), p_reason: String(formData.get('reason') ?? '').slice(0, 300) })
  if (error) return failed(formData, { error: databaseError(error) })
  if (!done) return failed(formData, { error: 'This booking can no longer be cancelled.' })
  revalidatePath('/', 'layout')
  return {}
}
