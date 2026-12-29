import { getDestination } from '@/lib/destinations'
import { staysNear } from '@/lib/map-hotels'
import { getRoadLine } from '@/lib/roads'
import { hasPosition, spotsOf } from '@/lib/stays'

// The road from a spot to a place to stay: /destinations/coxs-bazar/stay-road?spot=12&stay=34
export async function GET(request, { params }) {
  const place = await getDestination((await params).slug)
  const query = request.nextUrl.searchParams
  const spot = place && spotsOf(place).find(({ id }) => id === query.get('spot'))
  const stay = place && staysNear(place).find(({ id }) => String(id) === query.get('stay'))
  if (!spot || !stay || !hasPosition(stay)) return Response.json({ error: 'Not found' }, { status: 404 })
  const road = await getRoadLine([spot, stay])
  return road ? Response.json(road) : Response.json({ error: 'The road service is not available' }, { status: 503 })
}
