import { addMonths } from '@/components/DayPicker'
import { today } from '@/lib/booking-rules'
import { getAvailability } from '@/lib/partner-stays'
import { MAX_AHEAD } from '@/lib/rooms'
import { addDays } from '@/lib/seasons'

// The free rooms and prices of one month, for the calendar of a partner hotel.
export async function GET(request, { params }) {
  const { id } = await params
  const month = new URL(request.url).searchParams.get('month') ?? ''
  const first = today()
  const isMonth = /^20\d{2}-(0[1-9]|1[0-2])$/.test(month) && month >= first.slice(0, 7) && month <= addDays(first, MAX_AHEAD).slice(0, 7)
  if (!/^\d{1,15}$/.test(id) || !isMonth) return Response.json({ error: 'Not found' }, { status: 404 })
  const start = `${month}-01`
  return Response.json(await getAvailability(id, start < first ? first : start, `${addMonths(month, 1)}-01`), { headers: { 'Cache-Control': 'no-store' } })
}
