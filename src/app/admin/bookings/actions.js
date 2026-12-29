'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { adminClient } from '@/lib/admin'
import { databaseError, failed, invalid, saved } from '@/lib/form-state'
import { paymentMethods } from '@/lib/payments'

const tables = { stay: 'accommodation_bookings', transport: 'transport_bookings' }

const schema = z.object({
  status: z.enum(['confirmed', 'rejected']),
  admin_note: z.string().trim().max(255, 'Use at most 255 characters').transform((value) => value || null),
})

export async function decideBooking(kind, id, previousState, formData) {
  const supabase = await adminClient()
  if (!Object.hasOwn(tables, kind)) throw new Error('Unknown booking type')
  const result = schema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  // A booking the user cancelled in the meantime stays cancelled.
  const { data, error } = await supabase.from(tables[kind]).update(result.data)
    .eq('id', z.coerce.number().int().positive().parse(id)).neq('status', 'cancelled').select('id')
  if (error?.message === 'room_full') return failed(formData, { error: 'These rooms were booked by someone else in the meantime.' })
  if (error?.message === 'advance_missing') return failed(formData, { error: 'This room is booked when its first half is received. Record the payment instead.' })
  if (error?.message === 'checked_in') return failed(formData, { error: 'This guest has already checked in.' })
  if (error) return failed(formData, { error: databaseError(error) })
  revalidatePath('/', 'layout')
  return data.length ? saved() : failed(formData, { error: 'The user has cancelled this booking.' })
}

const deskProblems = {
  hold_over: 'This booking was not paid in time, and someone else has the room now.',
  not_payable: 'This half cannot be paid now.',
  already_paid: 'This half was already sent or received. Reload the page to see it.',
  not_possible: 'This is no longer possible. Reload the page.',
  wrong_day: 'Guests can check in from the first day of the booking until the day before they leave.',
  advance_missing: 'Record the first half of the payment before check-in.',
  too_early: 'You can mark this from the day after check-in.',
  room_full: 'These rooms were booked by someone else in the meantime.',
  number_taken: 'This room number is already booked for these days.',
  number_unknown: 'This type of room has no room with that number.',
  numbers_missing: 'Enter one number for each room, such as 501, 502.',
  bad_refund: 'Enter an amount between 0 and what the guest paid.',
  bill_closed: 'The last payment was already sent or received, so the bill cannot change.',
  bad_dates: 'Choose a check-in from today, and a check-out after it.',
  room_gone: 'Choose a type of room.',
  too_many_guests: 'This is too many guests for these rooms.',
  rest_missing: 'Record the second half of the payment before check-out.',
}
const idSchema = z.coerce.number().int().positive()

async function change(request) {
  const { error } = await request(await adminClient())
  if (error) return { code: error.code, error: deskProblems[error.message] ?? databaseError(error) }
  revalidatePath('/', 'layout')
  return {}
}
const runDesk = (name, values) => change((supabase) => supabase.rpc(name, values))

export const checkPayment = async (id, received) => runDesk('check_payment', { p_payment: idSchema.parse(id), p_received: Boolean(received) })
export const hotelDesk = async (id, step) => runDesk('hotel_desk', { p_booking: idSchema.parse(id), p_step: z.enum(['in', 'out', 'undo', 'no_show']).parse(step) })

const paymentSchema = z.object({
  method: z.enum(Object.keys(paymentMethods), 'Choose how the guest paid'),
  reference: z.string().trim().max(40, 'Use at most 40 characters'),
})

// Money that the hotel already has, for example cash at the desk.
export async function recordPayment(bookingId, part, previousState, formData) {
  const result = paymentSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)
  const { code, error } = await runDesk('record_payment', { p_booking: idSchema.parse(bookingId), p_part: part, p_method: result.data.method, p_reference: result.data.reference })
  if (code === '23505') return failed(formData, { fields: { reference: ['This transaction ID was already used'] } })
  return error ? failed(formData, { error }) : saved()
}

const wholeNumber = (min, max) => z.string().trim().min(1, 'Enter a number').transform(Number)
  .pipe(z.number('Enter a whole number').int('Enter a whole number').min(min, `Must be at least ${min}`).max(max, 'Too high'))
const shortText = (max) => z.string().trim().max(max, `Use at most ${max} characters`)

// Checks a form, then changes the database with its values.
async function saveForm(schema, formData, request, notice) {
  const result = schema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)
  const { code, error } = await change((supabase) => request(supabase, result.data))
  if (code === '23505') return failed(formData, { error: 'This transaction ID was already used.' })
  return error ? failed(formData, { error }) : saved(notice)
}

export const recordRefund = async (bookingId, previousState, formData) => saveForm(
  z.object({ amount: wholeNumber(0, 100_000_000), note: shortText(100) }), formData,
  (supabase, { amount, note }) => supabase.rpc('record_refund', { p_booking: idSchema.parse(bookingId), p_amount: amount, p_note: note }),
)
export const saveRoomNumbers = async (bookingId, previousState, formData) => saveForm(
  z.object({ room_numbers: shortText(100).transform((value) => value || null) }), formData,
  (supabase, values) => supabase.from('accommodation_bookings').update(values).eq('id', idSchema.parse(bookingId)),
)
export const addExtra = async (bookingId, previousState, formData) => saveForm(
  z.object({ name: shortText(100).min(1, 'Enter what it is for'), amount_bdt: wholeNumber(1, 1_000_000) }), formData,
  (supabase, values) => supabase.from('booking_extras').insert({ ...values, booking_id: idSchema.parse(bookingId) }), 'Added to the bill.',
)
export const removeExtra = async (id) => change((supabase) => supabase.from('booking_extras').delete().eq('id', idSchema.parse(id)))

const deskSchema = z.object({
  room_id: z.string().min(1, 'Choose a room').pipe(idSchema),
  check_in: z.iso.date('Choose a date'),
  check_out: z.iso.date('Choose a date'),
  rooms: wholeNumber(1, 20),
  guests: wholeNumber(1, 50),
  guest_name: shortText(120).min(1, 'Enter a name'),
  contact_phone: z.string().trim().regex(/^\+?[0-9 -]{6,20}$/, 'Enter a valid phone number'),
  guest_note: shortText(500),
  room_numbers: shortText(200),
  method: z.enum(Object.keys(paymentMethods), 'Choose how the guest paid'),
  reference: shortText(40),
}).refine(({ check_in: from, check_out: to }) => to > from, { path: ['check_out'], message: 'Must be after check-in' })

// For guests who call or stand at the desk.
export const bookAtDesk = async (previousState, formData) => saveForm(deskSchema, formData, (supabase, values) => supabase.rpc('desk_booking', {
  p_room: values.room_id, p_check_in: values.check_in, p_check_out: values.check_out, p_rooms: values.rooms, p_guests: values.guests,
  p_name: values.guest_name, p_phone: values.contact_phone, p_note: values.guest_note,
  p_numbers: values.room_numbers, p_method: values.method, p_reference: values.reference,
}), 'Booked and confirmed. You find it in the list above.')
