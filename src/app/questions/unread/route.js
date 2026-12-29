import { countQuestions } from '@/lib/questions'
import { getCurrentUser } from '@/lib/user'

// The numbers in the navbar. It asks again while a page is open, so new messages appear without a reload.
export async function GET() {
  const user = await getCurrentUser()
  const counts = user ? await countQuestions(user) : { answers: 0, waiting: 0 }
  return Response.json(counts, { headers: { 'Cache-Control': 'private, no-store' } })
}
