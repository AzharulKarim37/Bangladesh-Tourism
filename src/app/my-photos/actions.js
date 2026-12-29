'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { databaseError } from '@/lib/form-state'
import { STORY_BUCKET, storePhoto } from '@/lib/photos'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser, requireUser } from '@/lib/user'

const idSchema = z.coerce.number().int().positive()
const LIMIT_REACHED = 'P0001'

const photoSchema = z.object({
  destination_id: idSchema,
  attraction_id: z.string().transform((value) => value || null).pipe(idSchema.nullable()),
  caption: z.string().trim().min(1, 'Describe the photo').max(200, 'Use at most 200 characters'),
})

// Stores one photo, which waits for an admin. Returns { error } when it fails.
export async function addVisitorPhoto(formData) {
  const user = await getCurrentUser()
  if (!user) return { error: 'Please log in again.' }
  const result = photoSchema.safeParse({
    destination_id: formData.get('destination_id'), attraction_id: formData.get('attraction_id') ?? '', caption: formData.get('caption') ?? '',
  })
  if (!result.success) return { error: result.error.issues[0].message }

  const supabase = await createClient()
  const { path, problem } = await storePhoto(supabase, STORY_BUCKET, user.id, formData.get('file'))
  if (problem) return { error: problem }

  const { error } = await supabase.from('visitor_photos').insert({ ...result.data, image_path: path })
  if (error) {
    await supabase.storage.from(STORY_BUCKET).remove([path])
    return { error: error.code === LIMIT_REACHED ? 'You can share up to 10 photos of one place. Delete one to add another.' : databaseError(error) }
  }
  revalidatePath('/', 'layout')
  return {}
}

// The database only lets the owner and admins delete a photo.
export async function deleteVisitorPhoto(id) {
  await requireUser('/my-photos')
  const supabase = await createClient()
  const { data: photo, error } = await supabase
    .from('visitor_photos').delete().eq('id', idSchema.parse(id)).select('image_path').maybeSingle()
  if (error) return { error: databaseError(error) }
  if (photo) await supabase.storage.from(STORY_BUCKET).remove([photo.image_path])
  revalidatePath('/', 'layout')
  return {}
}
