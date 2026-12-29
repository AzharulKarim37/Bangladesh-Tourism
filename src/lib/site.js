import 'server-only'
import { cache } from 'react'
import { createClient } from './supabase/server'

const empty = { policies_changed_on: '2026-12-26' }

// Who runs this website, from the admin panel. `ready` is false before 16_site_details.sql has run.
export const getSiteDetails = cache(async () => {
  const supabase = await createClient()
  const { data, error } = await supabase.from('site_details').select('*').maybeSingle()
  if (error && !['PGRST205', '42P01'].includes(error.code)) throw new Error(`Could not load the site details: ${error.message}`)
  return { ...empty, ...data, ready: Boolean(data) }
})

export const memberNames = (site) => (site.members ?? '').split('\n').map((name) => name.trim()).filter(Boolean)

// The details that a visitor would see as a marked blank.
const needed = { team: 'team name', members: 'team members', university: 'university', department: 'department', email: 'email address' }
export const missingDetails = (site) => Object.keys(needed).filter((name) => !site[name]).map((name) => needed[name])
