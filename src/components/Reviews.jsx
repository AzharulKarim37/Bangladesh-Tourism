import Link from 'next/link'
import { AverageRating, Stars } from './Rating'
import ReviewForm from './ReviewForm'
import SubmitButton from './SubmitButton'
import { deleteOwnReview } from '@/app/destinations/actions'
import { formatDate } from '@/lib/format'
import { getReviews } from '@/lib/reviews'

const ownStatus = {
  pending: 'Waiting for approval. Only you can see it for now.',
  approved: 'Published.',
  rejected: 'Not approved. You can delete it and write a new one.',
}

function ReviewText({ review, author }) {
  return (
    <>
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="font-medium">{author}</span>
        <Stars rating={review.rating} />
        <span className="text-sm text-brand-900/75">{formatDate(review.created_at)}</span>
      </p>
      {review.comment && <p className="mt-1 whitespace-pre-line break-words">{review.comment}</p>}
    </>
  )
}

export default async function Reviews({ place, user }) {
  const { approved, own } = await getReviews(place.id, user?.id)

  return (
    <section id="reviews" className="mt-12 scroll-mt-14 border-t border-brand-100 pt-10">
      <h2 className="text-2xl font-bold">Reviews</h2>
      <p className="mb-4"><AverageRating average={place.rating_average} count={place.review_count} /></p>

      {!user && (
        <p>
          <Link href={`/login?next=${encodeURIComponent(`/destinations/${place.slug}`)}`} className="btn btn-soft btn-small">Log in</Link>
          {' '}to write a review.
        </p>
      )}
      {user && !own && <ReviewForm destinationId={place.id} slug={place.slug} />}
      {own && (
        <div className="panel p-4">
          <ReviewText review={own} author="Your review" />
          <p className="mb-3 mt-2 text-sm text-brand-900/75">{ownStatus[own.status]}</p>
          <form action={deleteOwnReview}>
            <input type="hidden" name="id" value={own.id} />
            <input type="hidden" name="slug" value={place.slug} />
            <SubmitButton variant="secondary">Delete my review</SubmitButton>
          </form>
        </div>
      )}

      {approved.length > 0 && (
        <ul className="mt-4 divide-y divide-brand-100">
          {approved.map((review) => (
            <li key={review.id} className="py-4"><ReviewText review={review} author={review.author_name} /></li>
          ))}
        </ul>
      )}
    </section>
  )
}
