import 'server-only'
import { cache } from 'react'
import { storyPhotoUrl } from './photos'
import { createClient } from './supabase/server'

const columns = 'id, title, body, image_path, image_alt, status, author_id, author_name, created_at, destination:destinations (name, slug)'
const STORY_LIMIT = 60

const withPhoto = (story) => ({
  ...story,
  photo: story.image_path && { url: storyPhotoUrl(story.image_path), alt: story.image_alt },
})

// The newest stories with a status, or the newest of one author in any status.
export async function getStories({ status, authorId }) {
  const supabase = await createClient()
  let query = supabase.from('posts').select(columns).order('created_at', { ascending: false }).limit(STORY_LIMIT)
  if (status) query = query.eq('status', status)
  if (authorId) query = query.eq('author_id', authorId)
  const { data, error } = await query
  if (error) throw new Error(`Could not load stories: ${error.message}`)
  return data.map(withPhoto)
}

// Null if it does not exist or the visitor may not see it.
export const getStory = cache(async (id) => {
  if (!/^\d{1,15}$/.test(id)) return null
  const supabase = await createClient()
  const { data, error } = await supabase.from('posts').select(columns).eq('id', id).maybeSingle()
  if (error) throw new Error(`Could not load the story: ${error.message}`)
  return data && withPhoto(data)
})
