'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { adminClient } from '@/lib/admin'
import { transportStatuses } from '@/lib/format'
import { databaseError, failed, invalid, saved } from '@/lib/form-state'

const trainNumber = z.string().regex(/^\d{1,5}$/)

const trainSchema = z.object({
  name: z.string().trim().min(1, 'Required').max(120, 'Use at most 120 characters'),
  off_day: z.enum(['none', '0', '1', '2', '3', '4', '5', '6'], 'Choose an option').transform((value) => (value === 'none' ? null : Number(value))),
  status: z.enum(Object.keys(transportStatuses), 'Choose an option'),
  status_note: z.string().trim().max(255, 'Use at most 255 characters').transform((value) => value || null),
  is_active: z.string().optional().transform(Boolean),
  needs_check: z.string().optional().transform(Boolean),
})

export async function saveTrain(number, previousState, formData) {
  const supabase = await adminClient()
  const result = trainSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)
  const { error } = await supabase.from('trains').update(result.data).eq('number', trainNumber.parse(number)).select('number').single()
  if (error) return failed(formData, { error: databaseError(error) })
  revalidatePath('/', 'layout')
  return saved()
}

// The form has two times for each stop: "arrival-3" and "departure-3".
export async function saveTimes(number, previousState, formData) {
  const supabase = await adminClient()
  const { data: stops, error: loadError } = await supabase.from('train_stops')
    .select('*').eq('train_number', trainNumber.parse(number)).order('position')
  if (loadError) return failed(formData, { error: databaseError(loadError) })

  const fields = {}
  const read = (name) => {
    const value = String(formData.get(name) ?? '').trim()
    if (value && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) fields[name] = ['Enter a time']
    return value || null
  }
  const rows = stops.map((stop, index) => {
    const arrival = read(`arrival-${stop.position}`)
    const departure = read(`departure-${stop.position}`)
    if (index === 0 && !departure) fields[`departure-${stop.position}`] = ['Required']
    if (index === stops.length - 1 && !arrival) fields[`arrival-${stop.position}`] = ['Required']
    if (!arrival && !departure) fields[`departure-${stop.position}`] ??= ['Enter at least one time']
    return { ...stop, arrival, departure }
  })
  if (Object.keys(fields).length) return failed(formData, { fields })

  const { error } = await supabase.from('train_stops').upsert(rows)
  if (error) return failed(formData, { error: databaseError(error) })
  revalidatePath('/', 'layout')
  return saved()
}
