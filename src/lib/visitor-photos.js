import 'server-only'
import { storyPhotoUrl } from './photos'
import { createClient } from './supabase/server'

const LIMIT = 100
const columns = 'id, image_path, caption, status, user_id, author_name, created_at, destination:destinations (id, name, slug), attraction:attractions (id, name)'

// The table does not exist before 13_visitor_photos.sql has run.
const isMissing = (error) => ['PGRST205', 'PGRST200', '42P01'].includes(error.code)

// Newest first. Admins can read every photo, so pages must always say which ones they want.
export async function getVisitorPhotos({ destinationId, status, userId, limit = LIMIT }) {
  const supabase = await createClient()
  let query = supabase.from('visitor_photos').select(columns).order('created_at', { ascending: false }).order('id').limit(limit)
  if (destinationId) query = query.eq('destination_id', destinationId)
  if (status) query = query.eq('status', status)
  if (userId) query = query.eq('user_id', userId)
  const { data, error } = await query
  if (error && isMissing(error)) return null
  if (error) throw new Error(`Could not load the visitor photos: ${error.message}`)
  // The place can be missing when an admin has hidden it.
  return data.filter(({ destination }) => destination).map(({ image_path: path, ...photo }) => ({ ...photo, url: storyPhotoUrl(path) }))
}
