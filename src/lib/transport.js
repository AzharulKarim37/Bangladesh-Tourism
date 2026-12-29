import 'server-only'
import { readFilters } from './explore'
import { divisions } from './format'
import { createClient } from './supabase/server'

export const readTransportFilters = (params) => readFilters(params, ['q', 'mode', 'status'])

function matches(option, { q, mode, status }) {
  if (mode && option.mode !== mode) return false
  if (status && option.status !== status) return false
  const { destination } = option
  const text = [option.operator, option.origin, destination.name, destination.district, divisions[destination.division]].join(' ').toLowerCase()
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word))
}

// Sorted by destination. The list is small, so it is searched in memory.
// Supabase returns at most 1,000 rows; move the filters into the query before reaching that.
// Admins can read hidden listings too, so only the admin page may set includeHidden.
export async function getTransport(filters, { includeHidden = false } = {}) {
  const supabase = await createClient()
  let query = supabase.from('transport_options')
    .select('*, destination:destinations!inner (id, name, slug, district, division, is_published)')
    .order('mode').order('operator').order('id')
  if (!includeHidden) query = query.eq('is_active', true).eq('destination.is_published', true)
  const { data, error } = await query
  if (error) throw new Error(`Could not load transport: ${error.message}`)
  return data.filter((option) => matches(option, filters))
    .sort((a, b) => a.destination.name.localeCompare(b.destination.name))
}
