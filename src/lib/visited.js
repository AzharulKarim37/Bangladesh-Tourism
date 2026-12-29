import 'server-only'
import { createClient } from './supabase/server'
import { getVisitorPhotos } from './visitor-photos'

// The table does not exist before 10_visited_districts.sql has run.
const isMissing = (error) => ['PGRST205', '42P01'].includes(error.code)

// Slugs of the districts the logged-in user has visited, or null when the table is missing.
export async function getVisitedDistricts() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('visited_districts').select('district')
  if (error && isMissing(error)) return null
  if (error) throw new Error(`Could not load the visited districts: ${error.message}`)
  return data.map((row) => row.district)
}

// Admins can read everyone's bookings, so every count is limited to this user.
export async function getActivity(userId) {
  const supabase = await createClient()
  const count = async (table) => {
    const { count: total, error } = await supabase
      .from(table).select('*', { count: 'exact', head: true }).eq('user_id', userId)
    if (error) throw new Error(`Could not count ${table}: ${error.message}`)
    return total
  }
  const [trips, stays, transport, favorites, photos] = await Promise.all([
    ...['itineraries', 'accommodation_bookings', 'transport_bookings', 'favorites'].map(count),
    getVisitorPhotos({ userId }),
  ])
  return { trips, bookings: stays + transport, favorites, photos: photos?.length ?? 0 }
}
