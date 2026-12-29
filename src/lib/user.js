import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { createClient } from './supabase/server'

// The logged-in user as { id, name, role }, or null. Deactivated accounts count as logged out.
// cache() means one lookup per request, however many components ask.
export const getCurrentUser = cache(async () => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile, error } = await supabase
    .from('profiles').select('id, name, role, is_active').eq('id', user.id).maybeSingle()
  if (error) throw new Error(`Could not load the profile: ${error.message}`)
  if (!profile?.is_active) return null
  return { id: profile.id, name: profile.name, role: profile.role }
})

// Redirects guests to the login page, then back to `path` afterwards.
export async function requireUser(path) {
  const user = await getCurrentUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`)
  return user
}
