import 'server-only'
import { createClient } from './supabase/server'

// Ids of the places the logged-in user saved, newest first.
export async function getFavoriteIds() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('favorites').select('destination_id').order('created_at', { ascending: false })
  if (error) throw new Error(`Could not load favorites: ${error.message}`)
  return data.map((favorite) => favorite.destination_id)
}
