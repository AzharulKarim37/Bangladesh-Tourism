import { tripRoadResponse } from '@/lib/trip-view'
import { getSharedTrip } from '@/lib/trips'

export async function GET(request, { params }) {
  return tripRoadResponse(await getSharedTrip((await params).token))
}
