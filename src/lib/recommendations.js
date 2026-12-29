import 'server-only'
import { divisions } from './format'

const TIMEOUT_MS = 4000

// Turns "tag=hills" from the ML service into "hills".
function readableReason(reason, categoryNames) {
  const [kind, value] = [reason.slice(0, reason.indexOf('=')), reason.slice(reason.indexOf('=') + 1)]
  if (kind === 'category') return categoryNames[value]
  if (kind === 'division') return divisions[value]
  return value
}

// Asks the Python service for all matches, best first, as [{ place, reasons }].
// Returns null when the service cannot be reached, so the page can show something else.
export async function getRecommendations({ destinations, preferences, favoriteIds }) {
  const url = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000'
  try {
    const response = await fetch(`${url}/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        places: destinations.map((place) => ({
          id: place.id,
          category: place.category.slug,
          division: place.division,
          tags: place.tags.map((tag) => tag.name),
        })),
        preferences,
        favorite_ids: favoriteIds,
        limit: Math.min(destinations.length, 100),
      }),
    })
    if (!response.ok) throw new Error(`Status ${response.status}: ${await response.text()}`)

    const { recommendations } = await response.json()
    const categoryNames = Object.fromEntries(destinations.map(({ category }) => [category.slug, category.name]))
    return recommendations.map(({ id, reasons }) => ({
      place: destinations.find((place) => place.id === id),
      reasons: reasons.map((reason) => readableReason(reason, categoryNames)),
    }))
  } catch (error) {
    console.error('The recommendation service is not available:', error.message)
    return null
  }
}
