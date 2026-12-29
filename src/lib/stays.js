// Rules for hotels near a spot. No database access, so the browser can use them too.
import { distanceKm } from './explore'
import { accommodationTypes, taka } from './format'

// A partner hotel can be booked here once it has rooms, which give it a price.
export const canBook = ({ is_partner: partner, price_per_night_bdt: price }) => Boolean(partner) && price > 0

export const hasPosition = ({ latitude, longitude }) => latitude != null && longitude != null

// The points of a destination that distances can be measured from: the place itself and its attractions on the map.
export function spotsOf(place) {
  const spot = (id, { name, latitude, longitude }) => ({ id, name, latitude, longitude })
  return [spot('place', place), ...place.attractions.filter(hasPosition).map((attraction) => spot(String(attraction.id), attraction))]
}

// Adds the straight-line distance and sorts by it. Partner hotels come first, and stays without a position last.
export function nearestStays(stays, spot) {
  return stays
    .map((stay) => ({ ...stay, distance: hasPosition(stay) ? distanceKm(spot, stay) : null }))
    .sort((a, b) => canBook(b) - canBook(a) || (a.distance ?? Infinity) - (b.distance ?? Infinity) || a.price_per_night_bdt - b.price_per_night_bdt)
}

export function formatDistance(km) {
  if (km < 0.995) return `${Math.max(10, Math.round(km * 100) * 10)} m`
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`
}

// Hotels from the map have no price.
export function nightlyPrice({ price_per_night_bdt: price, website, is_partner: partner }) {
  if (partner) return `From ${taka(price)} per night`
  if (price != null) return `${taka(price)} per night`
  return website ? 'See prices on the hotel website' : 'Ask the hotel for the price'
}

// For example "5-star resort".
export const stayKind = ({ type, stars }) => (stars ? `${stars}-star ${accommodationTypes[type].toLowerCase()}` : accommodationTypes[type])
