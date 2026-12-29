// What a step costs the whole group as [lowest, highest], or null when its fare is unknown.
export function stepCost({ fare_bdt: fare, fare_max_bdt: highest, seats }, travelers) {
  if (fare == null) return null
  const count = seats ? Math.ceil(travelers / seats) : travelers
  return [fare * count, (highest ?? fare) * count]
}
