import 'server-only'
import { createClient } from './supabase/server'

const REVIEW_LIMIT = 50

// The newest approved reviews of a place, and the visitor's own review in any state.
export async function getReviews(destinationId, userId) {
  const supabase = await createClient()
  const reviews = () => supabase
    .from('reviews').select('id, rating, comment, status, author_name, created_at').eq('destination_id', destinationId)

  let approvedQuery = reviews().eq('status', 'approved')
  if (userId) approvedQuery = approvedQuery.neq('user_id', userId)

  const [approved, own] = await Promise.all([
    approvedQuery.order('created_at', { ascending: false }).limit(REVIEW_LIMIT),
    userId ? reviews().eq('user_id', userId).maybeSingle() : { data: null, error: null },
  ])
  const error = approved.error || own.error
  if (error) throw new Error(`Could not load reviews: ${error.message}`)
  return { approved: approved.data, own: own.data }
}
