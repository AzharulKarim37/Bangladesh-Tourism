'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { adminClient } from '@/lib/admin'
import { idSchema } from '@/lib/admin-schemas'
import { databaseError, failed, invalid, saved } from '@/lib/form-state'
import { transportStatuses } from '@/lib/format'

const schema = z.object({
  status: z.enum(Object.keys(transportStatuses), 'Choose a status'),
  status_note: z.string().trim().max(255, 'Use at most 255 characters').transform((value) => value || null),
})

export async function setTransportStatus(id, previousState, formData) {
  const supabase = await adminClient()
  const result = schema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  const { status, status_note: note } = result.data
  const { data, error } = await supabase.from('transport_options')
    // An old reason must not come back with the next delay.
    .update({ status, status_note: status === 'on_time' ? null : note, status_updated_at: new Date().toISOString() })
    .eq('id', idSchema.parse(id)).select('id')
  if (error) return failed(formData, { error: databaseError(error) })
  revalidatePath('/', 'layout')
  return data.length ? saved() : failed(formData, { error: 'This transport has been deleted.' })
}
