'use server'

import { revalidatePath } from 'next/cache'
import { isDistrict } from '@/lib/districts'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

const DUPLICATE = '23505'

export async function setVisited(district, visited) {
  await requireUser('/my-map')
  if (!isDistrict(district)) return { error: 'Unknown district.' }

  const supabase = await createClient()
  const { error } = visited
    ? await supabase.from('visited_districts').insert({ district })
    : await supabase.from('visited_districts').delete().eq('district', district)
  if (error && error.code !== DUPLICATE) {
    console.error('Visited district error:', error)
    return { error: 'This change could not be saved. Please try again.' }
  }
  revalidatePath('/my-map')
  return {}
}
