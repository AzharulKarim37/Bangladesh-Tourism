import 'server-only'
import { withBusFares } from './bus-search'
import { getBuses } from './buses'
import { createClient } from './supabase/server'

// The tables do not exist before 11_journeys.sql has run.
const isMissing = (error) => ['PGRST205', 'PGRST200', '42P01'].includes(error.code)

function rows({ data, error }) {
  if (error && !isMissing(error)) throw new Error(`Could not load the routes: ${error.message}`)
  return data
}

// Null when the tables are missing. Includes the usual fares of the bus companies.
// Set `all` for only the links that admins entered, with the hidden ones, which only admins can read.
export async function getCityLinks({ all = false } = {}) {
  const supabase = await createClient()
  const query = supabase.from('city_links').select('*').order('town_a').order('town_b').order('mode').order('id')
  if (all) return rows(await query)
  const [links, buses] = await Promise.all([query.eq('is_active', true), getBuses()])
  return withBusFares(rows(links) ?? [], buses ?? [])
}

// Without a destination, the routes to every place.
export async function getLocalRoutes(destinationId = null, { all = false } = {}) {
  const supabase = await createClient()
  const query = supabase.from('local_routes').select('*, steps:local_steps (*)')
    .order('id')
    .order('position', { referencedTable: 'local_steps' }).order('id', { referencedTable: 'local_steps' })
  if (destinationId !== null) query.eq('destination_id', destinationId)
  return rows(await (all ? query : query.eq('is_active', true)))
}

// Entry fees and activities of every place. Null before 18_precise_budgets.sql has run.
export async function getPlaceCosts() {
  const supabase = await createClient()
  return rows(await supabase.from('place_costs').select('*').order('name'))
}

// How season and weekends change room prices. Null before 19_season_prices.sql has run.
export async function getPriceRules({ all = false } = {}) {
  const supabase = await createClient()
  const query = supabase.from('price_rules').select('*').order('kind', { ascending: false }).order('first_day').order('id')
  return rows(await (all ? query : query.eq('is_active', true)))
}
