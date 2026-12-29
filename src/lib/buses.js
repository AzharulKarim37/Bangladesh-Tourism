import 'server-only'
import { cache } from 'react'
import { createClient } from './supabase/server'

const isMissing = (error) => ['PGRST205', 'PGRST200', '42P01'].includes(error.code)

// Every bus route with its companies. Null before 20_buses.sql has run.
// Set `all` to include hidden routes and companies, which only admins can read.
export const getBuses = cache(async (all = false) => {
  const supabase = await createClient()
  const query = supabase.from('bus_routes').select('*, services:bus_services (*)').order('id').order('company', { referencedTable: 'bus_services' })
  const { data, error } = await (all ? query : query.eq('is_active', true).eq('bus_services.is_active', true))
  if (error && !isMissing(error)) throw new Error(`Could not load the buses: ${error.message}`)
  return error ? null : data
})
