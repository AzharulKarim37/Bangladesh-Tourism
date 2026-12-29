'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { PHOTO_BUCKET, adminClient } from '@/lib/admin'
import { recordSchemas } from '@/lib/admin-schemas'
import { databaseError, failed, invalid, saved } from '@/lib/form-state'
import { storePhoto } from '@/lib/photos'
import { addDays } from '@/lib/seasons'

const refreshSite = () => revalidatePath('/', 'layout')
const idSchema = z.coerce.number().int().positive()
const optionalText = (max) => z.string().trim().max(max, `Use at most ${max.toLocaleString('en')} characters`).transform((value) => value || null)
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:\d\d)?$/, 'Enter a time')

const optionalNumber = (min, max) => z.union([
  z.literal('').transform(() => null),
  z.coerce.number('Enter a number').int('Enter a whole number').min(min, `Must be at least ${min}`).max(max, 'Too high'),
])

const partnerSchema = z.object({
  check_in_time: time,
  check_out_time: time,
  facilities: optionalText(1000),
  house_rules: optionalText(2000),
  free_cancel_days: optionalNumber(0, 90),
  late_refund_percent: optionalNumber(0, 100),
})

// id is null for a new hotel. The price comes from its rooms, so the form does not ask for it.
export async function savePartner(id, previousState, formData) {
  const supabase = await adminClient()
  const entries = { ...Object.fromEntries(formData), price_per_night_bdt: '0' }
  const results = [recordSchemas.accommodations.safeParse(entries), partnerSchema.safeParse(entries)]
  if (id === null) results.push(z.object({ destination_id: z.coerce.number().int().positive('Choose a destination') }).safeParse(entries))
  const problems = results.filter((result) => !result.success).map((result) => z.flattenError(result.error).fieldErrors)
  if (problems.length) return failed(formData, { fields: Object.assign({}, ...problems) })

  const values = { ...Object.assign({}, ...results.map((result) => result.data)), is_partner: true }
  const { data: stay, error } = id === null
    ? await supabase.from('accommodations').insert(values).select('id').single()
    : await supabase.from('accommodations').update(values).eq('id', idSchema.parse(id)).select('id').single()
  if (error) return failed(formData, { error: databaseError(error) })
  refreshSite()
  if (id === null) redirect(`/admin/partners/${stay.id}`)
  return saved()
}

// Turns a hotel that is already on the website into a partner, or back.
export async function setPartner(id, isPartner) {
  const supabase = await adminClient()
  const stayId = idSchema.parse(id)
  const { error } = await supabase.from('accommodations').update({ is_partner: Boolean(isPartner) }).eq('id', stayId)
  if (error) return { error: databaseError(error) }
  refreshSite()
  redirect(isPartner ? `/admin/partners/${stayId}` : '/admin/partners')
}

const MAX_DAYS_AT_ONCE = 366
const daysSchema = z.object({
  room_id: z.coerce.number('Choose a room').int().positive('Choose a room'),
  from: z.iso.date('Choose a date'),
  to: z.iso.date('Choose a date'),
  open_rooms: optionalNumber(0, 500),
  price_bdt: optionalNumber(1, 1_000_000),
}).superRefine(({ from, to }, context) => {
  if (to < from) context.addIssue({ code: 'custom', path: ['to'], message: 'Must not be before the first day' })
  else if (addDays(from, MAX_DAYS_AT_ONCE) <= to) context.addIssue({ code: 'custom', path: ['to'], message: 'Choose at most one year' })
})

// Changes the price or the number of rooms on some days. With both left empty, the days become ordinary again.
export async function saveRoomDays(stayId, previousState, formData) {
  const supabase = await adminClient()
  const result = daysSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)
  const { room_id, from, to, open_rooms, price_bdt } = result.data
  const { data: room } = await supabase.from('stay_rooms').select('id, total_rooms').eq('id', room_id).eq('accommodation_id', idSchema.parse(stayId)).maybeSingle()
  if (!room) return failed(formData, { fields: { room_id: ['Choose a room'] } })
  if (open_rooms > room.total_rooms) return failed(formData, { fields: { open_rooms: [`This room type has ${room.total_rooms} rooms`] } })

  const days = supabase.from('stay_room_days')
  const rows = []
  for (let day = from; day <= to; day = addDays(day, 1)) rows.push({ room_id, day, open_rooms, price_bdt })
  const { error } = open_rooms === null && price_bdt === null
    ? await days.delete().eq('room_id', room_id).gte('day', from).lte('day', to)
    : await days.upsert(rows)
  if (error) return failed(formData, { error: databaseError(error) })
  refreshSite()
  return saved(rows.length === 1 ? 'Saved for 1 day.' : `Saved for ${rows.length} days.`)
}

const photoSchema = z.object({
  alt_text: z.string().trim().min(1, 'Describe the photo').max(200, 'Use at most 200 characters'),
  credit: optionalText(200),
  part_id: z.union([z.literal('').transform(() => null), idSchema]).optional(), // the room it shows
})

export async function uploadStayPhoto(id, previousState, formData) {
  const supabase = await adminClient()
  const stayId = idSchema.parse(id)
  const result = photoSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)
  const { part_id: roomId, ...values } = result.data
  if (roomId) {
    const { data: room } = await supabase.from('stay_rooms').select('id').eq('id', roomId).eq('accommodation_id', stayId).maybeSingle()
    if (!room) return failed(formData, { error: 'This room was deleted.' })
  }
  const { path, problem } = await storePhoto(supabase, PHOTO_BUCKET, `stay-${stayId}`, formData.get('file'))
  if (problem) return failed(formData, { fields: { file: [problem] } })
  const bucket = supabase.storage.from(PHOTO_BUCKET)
  const { error } = await supabase.from('stay_photos')
    .insert({ ...values, accommodation_id: stayId, room_id: roomId ?? null, url: bucket.getPublicUrl(path).data.publicUrl })
  if (error) {
    await bucket.remove([path])
    return failed(formData, { error: databaseError(error) })
  }
  refreshSite()
  return saved('Photo added.')
}

export async function deleteStayPhoto(id) {
  const supabase = await adminClient()
  const { data: photo, error } = await supabase.from('stay_photos').delete().eq('id', idSchema.parse(id)).select('url').maybeSingle()
  if (error) return { error: databaseError(error) }
  const path = photo?.url.split(`/${PHOTO_BUCKET}/`)[1]
  if (path) await supabase.storage.from(PHOTO_BUCKET).remove([path])
  refreshSite()
  return {}
}
