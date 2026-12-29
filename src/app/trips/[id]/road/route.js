import { tripRoadResponse } from '@/lib/trip-view'
import { getTrip } from '@/lib/trips'
import { getCurrentUser } from '@/lib/user'

// The road line of the user's own trip. The map asks for it separately, because it is large and can be slow.
export async function GET(request, { params }) {
  return tripRoadResponse(await getCurrentUser() && await getTrip((await params).id))
}
