'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

const schema = z.object({
  id: z.coerce.number().int().positive(),
  status: z.enum(['approved', 'rejected']),
})

async function moderate(table, formData) {
  const user = await requireUser('/admin')
  if (user.role !== 'admin') throw new Error('Admins only')

  const { id, status } = schema.parse(Object.fromEntries(formData))
  const supabase = await createClient()
  const { error } = await supabase.from(table).update({ status }).eq('id', id)
  if (error) throw new Error(`Could not update the status: ${error.message}`)
  revalidatePath('/', 'layout')
}

export async function moderateReview(formData) {
  await moderate('reviews', formData)
}

export async function moderateStory(formData) {
  await moderate('posts', formData)
}

export async function moderatePhoto(formData) {
  await moderate('visitor_photos', formData)
}
