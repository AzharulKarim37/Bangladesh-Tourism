'use client'

import { useActionState } from 'react'
import SubmitButton from './SubmitButton'
import { submitReview } from '@/app/destinations/actions'

const ratings = [[5, 'Excellent'], [4, 'Good'], [3, 'Average'], [2, 'Poor'], [1, 'Very poor']]

export default function ReviewForm({ destinationId, slug }) {
  const [state, action] = useActionState(submitReview, {})
  const ratingError = state.fields?.rating?.[0]
  const commentError = state.fields?.comment?.[0]

  return (
    // The key restores the chosen rating after a failed attempt.
    <form key={state.values?.rating} action={action} className="space-y-4 card p-4">
      <h3 className="font-semibold">Write a review</h3>
      <input type="hidden" name="destination_id" value={destinationId} />
      <input type="hidden" name="slug" value={slug} />
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      <div>
        <label htmlFor="rating" className="mb-1 block text-sm font-medium">Rating</label>
        <select
          id="rating"
          name="rating"
          defaultValue={state.values?.rating ?? ''}
          aria-invalid={Boolean(ratingError)}
          aria-describedby={ratingError ? 'rating-error' : undefined}
          className="field"
        >
          <option value="">Choose a rating</option>
          {ratings.map(([value, label]) => <option key={value} value={value}>{value} – {label}</option>)}
        </select>
        {ratingError && <p id="rating-error" role="alert" className="mt-1 text-sm text-red-800">{ratingError}</p>}
      </div>
      <div>
        <label htmlFor="comment" className="mb-1 block text-sm font-medium">Comment (optional)</label>
        <textarea
          id="comment"
          name="comment"
          rows={4}
          maxLength={2000}
          defaultValue={state.values?.comment ?? ''}
          aria-invalid={Boolean(commentError)}
          aria-describedby={commentError ? 'comment-error' : undefined}
          className="w-full field"
        />
        {commentError && <p id="comment-error" role="alert" className="mt-1 text-sm text-red-800">{commentError}</p>}
      </div>
      <SubmitButton>Submit review</SubmitButton>
    </form>
  )
}
