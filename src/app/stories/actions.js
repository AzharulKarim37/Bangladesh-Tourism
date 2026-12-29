'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { databaseError, failed, invalid } from '@/lib/form-state'
import { STORY_BUCKET, hasFile, storePhoto } from '@/lib/photos'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

const idSchema = z.coerce.number().int().positive()

const storySchema = z.object({
  title: z.string().trim().min(1, 'Enter a title').max(160, 'Use at most 160 characters'),
  destination_id: z.string().transform((value) => value || null).pipe(idSchema.nullable()),
  body: z.string().trim().min(50, 'Write at least 50 characters').max(20000, 'Use at most 20,000 characters'),
  image_alt: z.string().trim().max(200, 'Use at most 200 characters').transform((value) => value || null),
})

export async function submitStory(previousState, formData) {
  const user = await requireUser('/stories/new')
  const result = storySchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)

  const file = formData.get('file')
  const story = { ...result.data, image_path: null }
  const supabase = await createClient()
  if (hasFile(file)) {
    if (!story.image_alt) return failed(formData, { fields: { image_alt: ['Describe the photo'] } })
    const { path, problem } = await storePhoto(supabase, STORY_BUCKET, user.id, file)
    if (problem) return failed(formData, { fields: { file: [problem] } })
    story.image_path = path
  }

  const { data, error } = await supabase.from('posts').insert(story).select('id').single()
  if (error) {
    if (story.image_path) await supabase.storage.from(STORY_BUCKET).remove([story.image_path])
    return failed(formData, { error: databaseError(error) })
  }
  revalidatePath('/', 'layout')
  redirect(`/stories/${data.id}`)
}

// The database only lets authors and admins delete a story.
export async function deleteStory(id) {
  await requireUser('/stories')
  const supabase = await createClient()
  const { data: story, error } = await supabase
    .from('posts').delete().eq('id', idSchema.parse(id)).select('image_path').maybeSingle()
  if (error) return { error: databaseError(error) }
  if (story?.image_path) await supabase.storage.from(STORY_BUCKET).remove([story.image_path])
  revalidatePath('/', 'layout')
  redirect('/stories')
}
