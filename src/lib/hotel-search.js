import 'server-only'
import websites from '@/data/hotel-websites.json'
import { distanceKm } from './explore'
import { HOTEL_KINDS, readHotels } from './map-hotel.mjs'

// Finds real hotels in OpenStreetMap through the free Overpass service. It asks for light use and a visible credit.
const SERVER = 'https://overpass-api.de/api/interpreter'
const MAX_REMEMBERED = 30

// The same search is answered from memory while the server runs.
const remembered = new Map()

async function send(query) {
  const response = await fetch(SERVER, {
    method: 'POST',
    headers: { 'User-Agent': 'tourism-trip-planner' },
    body: new URLSearchParams({ data: query }),
    cache: 'no-store',
    signal: AbortSignal.timeout(12_000),
  })
  if (!response.ok) throw new Error(`Status ${response.status}`)
  return (await response.json()).elements
}

async function ask(query) {
  if (remembered.has(query)) return remembered.get(query)
  try {
    // The service is sometimes busy for a moment, so a failed search is tried once more.
    const elements = await send(query).catch(() => send(query))
    if (remembered.size >= MAX_REMEMBERED) remembered.delete(remembered.keys().next().value)
    remembered.set(query, elements)
    return elements
  } catch (error) {
    console.error('The hotel search is not available:', error.message)
    return null
  }
}

// Named hotels within `km` of the spot, nearest first, or null when the service cannot answer.
export async function findHotels(spot, km) {
  const elements = await ask(
    `[out:json][timeout:10];nwr["tourism"~"^(${HOTEL_KINDS})$"]["name"](around:${km * 1000},${spot.latitude},${spot.longitude});out center tags 300;`,
  )
  if (!elements) return null

  const byName = new Map()
  const hotels = readHotels(elements)
    // Links from the map can be old or unsafe, so only checked ones are filled in.
    .map((hotel) => ({ ...hotel, website: websites[hotel.name] ?? '', distance: distanceKm(spot, hotel) }))
    .sort((a, b) => a.distance - b.distance)
  for (const hotel of hotels) {
    const key = hotel.name.toLowerCase()
    if (key && !byName.has(key)) byName.set(key, hotel)
  }
  return [...byName.values()]
}
