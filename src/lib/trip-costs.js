import 'server-only'
import { cache } from 'react'
import { estimateBudget } from './budget'
import { getCityLinks, getLocalRoutes, getPlaceCosts, getPriceRules } from './journey-data'
import { getRoadDistances } from './roads'
import { findStart } from './starts'

// The fares, entry fees, activities and season prices that admins entered. Budgets use them before any estimate.
export const getFares = cache(async () => {
  const [links, routes, costs, rules] = await Promise.all([getCityLinks(), getLocalRoutes(), getPlaceCosts(), getPriceRules()])
  return { links: links ?? [], routes: routes ?? [], costs: costs ?? [], rules: rules ?? [], town: findStart }
})

// The cost of the same trip to each place, as a Map from place id to budget.
export async function getTripCosts(places, { start, days, travelers, transportMode, travelStyle, startDate }) {
  const [fares, roadKm] = await Promise.all([getFares(), getRoadDistances([start, ...places])])
  return new Map(places.map((place) => [
    place.id, estimateBudget({ start, stops: [{ day: 1, place }], days, travelers, transportMode, travelStyle, startDate, roadKm, fares }),
  ]))
}
