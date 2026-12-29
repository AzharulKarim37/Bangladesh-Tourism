import { getDestinations } from '@/lib/destinations'
import { getRoadLine } from '@/lib/roads'
import { findStart, isStart } from '@/lib/starts'

// The road from one of the listed towns to a destination: /destinations/kuakata/road?from=khulna
export async function GET(request, { params }) {
  const { slug } = await params
  const from = request.nextUrl.searchParams.get('from')
  const place = isStart(from) && (await getDestinations()).find((destination) => destination.slug === slug)
  if (!place) return Response.json({ error: 'Not found' }, { status: 404 })
  const road = await getRoadLine([findStart(from), place])
  return road ? Response.json(road) : Response.json({ error: 'The road service is not available' }, { status: 503 })
}
