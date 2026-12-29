import 'server-only'
import websites from '@/data/hotel-websites.json'
import hotels from '@/data/map-hotels.json'
import { distanceKm } from './explore'
import { canBook, spotsOf } from './stays'

const NEAR_KM = 20
const MAX_FOR_EACH_SPOT = 40
// For places far from any town, such as the Sundarbans.
const FAR_KM = 60
const MAX_FAR = 5

const nearest = (spot, km, count) => hotels
  .map((hotel) => ({ hotel, distance: distanceKm(spot, hotel) }))
  .filter(({ distance }) => distance <= km)
  .sort((a, b) => a.distance - b.distance)
  .slice(0, count)
  .map(({ hotel }) => hotel)

// The hotels an admin added, followed by other real hotels from OpenStreetMap near the place and its spots.
// Only partner hotels can be booked here.
export function staysNear(place) {
  const added = place.accommodations.filter((stay) => !stay.is_partner || canBook(stay))
  const isAdded = (hotel) => added.some((stay) => (
    stay.name.toLowerCase() === hotel.name.toLowerCase() || (stay.latitude != null && distanceKm(stay, hotel) < 0.01)
  ))
  let found = spotsOf(place).flatMap((spot) => nearest(spot, NEAR_KM, MAX_FOR_EACH_SPOT))
  if (!found.length) found = nearest(place, FAR_KM, MAX_FAR)

  const byName = new Map()
  for (const hotel of found) {
    const key = hotel.name.toLowerCase()
    if (!byName.has(key) && !isAdded(hotel)) byName.set(key, { price_per_night_bdt: null, ...hotel, website: websites[hotel.name], fromMap: true })
  }
  return [...added, ...byName.values()]
}
