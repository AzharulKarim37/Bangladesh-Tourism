import 'server-only'

// Free public routing server for OpenStreetMap roads and ferries. It asks for light use and a visible credit.
const SERVER = 'https://router.project-osrm.org'
const MAX_TABLE_PLACES = 100
const MAX_REMEMBERED = 100
const RETRY_AFTER_MS = 30_000

// Roads rarely change, so answers are kept in memory while the server runs.
const remembered = new Map()
let retryAt = 0

// Returns null when the service cannot answer. After a failure it is left alone for a moment,
// so pages do not wait for it again and again.
async function ask(path, timeout) {
  if (remembered.has(path)) return remembered.get(path)
  if (Date.now() < retryAt) return null
  try {
    const response = await fetch(SERVER + path, {
      headers: { 'User-Agent': 'tourism-trip-planner' },
      cache: 'no-store',
      signal: AbortSignal.timeout(timeout),
    })
    if (!response.ok) throw new Error(`Status ${response.status}`)
    const answer = await response.json()
    if (remembered.size >= MAX_REMEMBERED) remembered.delete(remembered.keys().next().value)
    remembered.set(path, answer)
    return answer
  } catch (error) {
    console.error('The road service is not available:', error.message)
    retryAt = Date.now() + RETRY_AFTER_MS
    return null
  }
}

const coordinates = (places) => places.map(({ latitude, longitude }) => `${longitude},${latitude}`).join(';')

// Returns a function that gives the road distance in km between two of the places, or null.
export async function getRoadDistances(places) {
  // Sorted, so a different order of the same places gives the same request.
  const all = [...new Map(places.map((place) => [place.id, place])).values()]
    .sort((a, b) => String(a.id).localeCompare(String(b.id)))
  if (all.length < 2 || all.length > MAX_TABLE_PLACES) return null
  const answer = await ask(`/table/v1/driving/${coordinates(all)}?annotations=distance`, 4000)
  if (!answer?.distances || answer.distances.flat().includes(null)) return null

  const index = new Map(all.map((place, position) => [place.id, position]))
  return (from, to) => answer.distances[index.get(from.id)][index.get(to.id)] / 1000
}

// The road through the places in this order, for the map, with its length in km. Returns null when there is none.
// `gaps` are the straight parts between the end of the road and a place that no road reaches.
export async function getRoadLine(route) {
  const answer = await ask(`/route/v1/driving/${coordinates(route)}?overview=full&geometries=geojson`, 10_000)
  if (!answer?.routes?.length) return null
  const swap = ([longitude, latitude]) => [latitude, longitude]
  return {
    // One decimal for short ways, such as from a beach to a hotel.
    km: answer.routes[0].distance < 10_000 ? Math.round(answer.routes[0].distance / 100) / 10 : Math.round(answer.routes[0].distance / 1000),
    line: answer.routes[0].geometry.coordinates.map(swap),
    gaps: answer.waypoints
      .map(({ location, distance }, index) => ({ distance, ends: [swap(location), [route[index].latitude, route[index].longitude]] }))
      .filter(({ distance }) => distance > 500)
      .map(({ ends }) => ends),
  }
}
