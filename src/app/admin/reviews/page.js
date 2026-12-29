import Link from 'next/link'
import { moderateReview } from '../moderation'
import { ModerationButtons, StatusTabs, readStatus } from '@/components/admin/Moderation'
import AdminsOnly from '@/components/AdminsOnly'
import { Stars } from '@/components/Rating'
import { formatDate } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Reviews' }

const PAGE_LIMIT = 50

export default async function AdminReviewsPage({ searchParams }) {
  const user = await requireUser('/admin/reviews')
  if (user.role !== 'admin') return <AdminsOnly />

  const status = readStatus(await searchParams)
  const supabase = await createClient()
  const { data: reviews, error } = await supabase
    .from('reviews')
    .select('id, rating, comment, author_name, created_at, destination:destinations (name, slug)')
    .eq('status', status)
    .order('created_at', { ascending: status === 'pending' })
    .limit(PAGE_LIMIT)
  if (error) throw new Error(`Could not load reviews: ${error.message}`)

  return (
    <>
      <h1 className="mb-4 page-title">Reviews</h1>
      <StatusTabs path="/admin/reviews" status={status} />

      {reviews.length === 0 ? <p>No reviews here.</p> : (
        <ul className="space-y-4">
          {reviews.map((review) => (
            <li key={review.id} className="card p-4">
              <Link href={`/destinations/${review.destination.slug}`} className="btn btn-soft btn-small">{review.destination.name}</Link>
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span>{review.author_name}</span>
                <Stars rating={review.rating} />
                <span className="text-sm text-brand-900/75">{formatDate(review.created_at)}</span>
              </p>
              <p className="mt-1 whitespace-pre-line break-words">{review.comment || <em>No comment</em>}</p>
              <ModerationButtons action={moderateReview} id={review.id} status={status} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
