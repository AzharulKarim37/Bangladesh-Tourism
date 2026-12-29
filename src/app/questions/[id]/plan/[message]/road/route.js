import { getPlan } from '@/lib/questions'
import { tripRoadResponse } from '@/lib/trip-view'
import { getCurrentUser } from '@/lib/user'

export async function GET(request, { params }) {
  const { id, message } = await params
  const user = await getCurrentUser()
  return tripRoadResponse(user && await getPlan(id, message))
}
