'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

const DUPLICATE = '23505'
const idSchema = z.coerce.number().int().positive()

const placePath = (formData) => `/destinations/${encodeURIComponent(formData.get('slug') ?? '')}`

export async function setFavorite(formData) {
  await requireUser(placePath(formData))
  const id = idSchema.parse(formData.get('destination_id'))
  const supabase = await createClient()

  const { error } = formData.get('save') === 'yes'
    ? await supabase.from('favorites').insert({ destination_id: id })
    : await supabase.from('favorites').delete().eq('destination_id', id)
  if (error && error.code !== DUPLICATE) throw new Error(`Could not update favorites: ${error.message}`)
  revalidatePath('/', 'layout')
}

const reviewSchema = z.object({
  destination_id: idSchema,
  rating: z.coerce.number('Choose a rating').int().min(1, 'Choose a rating').max(5, 'Choose a rating'),
  comment: z.string().trim().max(2000, 'Use at most 2,000 characters').transform((text) => text || null),
})

export async function submitReview(previousState, formData) {
  await requireUser(placePath(formData))
  const values = { rating: formData.get('rating'), comment: formData.get('comment') }
  const result = reviewSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return { fields: z.flattenError(result.error).fieldErrors, values }

  const supabase = await createClient()
  const { error } = await supabase.from('reviews').insert(result.data)
  if (error && error.code !== DUPLICATE) {
    console.error('Review error:', error)
    return { error: 'Your review could not be saved. Please try again.', values }
  }
  // The page now shows the saved review in place of the form.
  revalidatePath('/', 'layout')
  return {}
}

export async function deleteOwnReview(formData) {
  const user = await requireUser(placePath(formData))
  const supabase = await createClient()
  const { error } = await supabase
    .from('reviews').delete().eq('id', idSchema.parse(formData.get('id'))).eq('user_id', user.id)
  if (error) throw new Error(`Could not delete the review: ${error.message}`)
  revalidatePath('/', 'layout')
}
