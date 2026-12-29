import { getRoadLine } from '@/lib/roads'
import { findStart, isStart } from '@/lib/starts'

// The road between two of the listed towns: /buses/road?from=dhaka&to=sylhet
export async function GET(request) {
  const [from, to] = ['from', 'to'].map((name) => request.nextUrl.searchParams.get(name))
  if (!isStart(from) || !isStart(to) || from === to) return Response.json({ error: 'Not found' }, { status: 404 })
  const road = await getRoadLine([findStart(from), findStart(to)])
  return road ? Response.json(road) : Response.json({ error: 'The road service is not available' }, { status: 503 })
}
