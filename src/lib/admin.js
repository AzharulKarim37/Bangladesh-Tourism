import 'server-only'
import { createClient } from './supabase/server'
import { requireUser } from './user'

export const PHOTO_BUCKET = 'destination-images'

// For server actions. The database enforces the same rule.
export async function adminClient() {
  const user = await requireUser('/admin')
  if (user.role !== 'admin') throw new Error('Admins only')
  return createClient()
}

export function slugify(name) {
  const slug = name.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  // Names written only in Bangla have no Latin letters to use.
  return slug || `place-${crypto.randomUUID().slice(0, 8)}`
}
