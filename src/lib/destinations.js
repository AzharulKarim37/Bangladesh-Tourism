import 'server-only'
import { cache } from 'react'
import { splitDailyCost } from './budget'
import { createClient } from './supabase/server'

// The separate prices do not exist before 15_real_budgets.sql and 18_precise_budgets.sql have run.
export const withCosts = (place) => ({
  ...place,
  daily_cost_max_bdt: place.daily_cost_max_bdt ?? place.daily_cost_bdt,
  room_min_bdt: place.room_min_bdt ?? 1500,
  room_max_bdt: place.room_max_bdt ?? 3000,
  ...(place.food_min_bdt == null && splitDailyCost({ ...place, daily_cost_max_bdt: place.daily_cost_max_bdt ?? place.daily_cost_bdt })),
})

// Loads every published place, sorted by name. The list is small, so pages search it in memory.
// Supabase returns at most 1,000 rows; move the filters into the query before reaching that.
export const getDestinations = cache(async () => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('destinations')
    .select(`
      *, category:categories (name, slug), tags (name), attractions (name),
      images:destination_images (id, url, alt_text, credit, is_cover),
      accommodations (*), transport_options (*)
    `)
    .eq('is_published', true)
    .order('name')
  if (error) throw new Error(`Could not load destinations: ${error.message}`)
  return data.map(withCosts)
})

// One place with everything its page shows, or null.
export const getDestination = cache(async (slug) => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('destinations')
    .select(`
      *, category:categories (name, slug), tags (name),
      images:destination_images (*),
      attractions (*),
      accommodations (*),
      transport_options (*)
    `)
    .eq('slug', slug)
    .eq('is_published', true)
    .eq('accommodations.is_active', true)
    .eq('transport_options.is_active', true)
    .order('name', { referencedTable: 'attractions' })
    .order('price_per_night_bdt', { referencedTable: 'accommodations' })
    .order('fare_bdt', { referencedTable: 'transport_options' })
    .maybeSingle()
  if (error) throw new Error(`Could not load the destination: ${error.message}`)
  return data && withCosts(data)
})
