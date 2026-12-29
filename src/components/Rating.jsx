// The average of all approved reviews, for example "★ 4.5 (12 reviews)".
export function AverageRating({ average, count }) {
  if (!count) return <span className="text-brand-900/75">No reviews yet</span>
  return (
    <span>
      <span aria-hidden="true" className="text-bloom-600">★ </span>
      {Number(average).toFixed(1)} ({count} {count === 1 ? 'review' : 'reviews'})
    </span>
  )
}

export function Stars({ rating }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className="text-bloom-600">
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  )
}
