import 'server-only'
import { estimateBudget, withOwnCosts } from './budget'
import { getRoadDistances, getRoadLine } from './roads'
import { describeLegs, estimatedKm } from './route'
import { getFares } from './trip-costs'
import { placedStops } from './trips'

// Everything the trip pages show about a trip: its stops, distances, budget and map points.
// `roadKm` is null when only estimated distances are available.
export async function describeTrip(trip) {
  const { start } = trip
  const stops = placedStops(trip)
  const [roadKm, fares] = await Promise.all([getRoadDistances([start, ...stops.map((stop) => stop.place)]), getFares()])
  const km = roadKm ?? estimatedKm
  const budgetInput = {
    start,
    days: trip.days, travelers: trip.travelers, transportMode: trip.transport_mode, accommodationType: trip.accommodation_type,
    travelStyle: trip.travel_style, startDate: trip.start_date,
  }
  return {
    stops, roadKm, km, budgetInput,
    legs: stops.length ? describeLegs(start, stops, km, trip.days) : [],
    budget: withOwnCosts(estimateBudget({ ...budgetInput, stops, roadKm, fares }), trip.own_costs, trip.travelers),
    points: [
      { ...start, note: 'Start and end', highlight: true },
      ...stops.map(({ id, day, place }, index) => ({
        id, name: place.name, latitude: place.latitude, longitude: place.longitude,
        note: `Day ${day}`, href: `/destinations/${place.slug}`, number: index + 1,
      })),
    ],
  }
}

// Answers the map's request for the road line. `trip` is null when the visitor may not see it.
export async function tripRoadResponse(trip) {
  const stops = trip ? placedStops(trip) : []
  if (!stops.length) return Response.json({ error: 'Trip not found' }, { status: 404 })
  const road = await getRoadLine([trip.start, ...stops.map((stop) => stop.place), trip.start])
  return road ? Response.json(road) : Response.json({ error: 'The road service is not available' }, { status: 503 })
}
