import 'server-only'
import { cache } from 'react'
import { createClient } from './supabase/server'
import { hasPosition } from './stays'
// The real railway between stations that follow each other on a train, by station ids: { "7-83": { km, line } }.
// Made from OpenStreetMap tracks (ODbL). Lines start at the station with the lower id.
import railLines from '@/data/rail-lines.json'

// Before 09_trains.sql has run, the tables do not exist. Other pages keep working without trains.
const isMissing = (error) => ['PGRST205', '42P01'].includes(error.code)

export const getStations = cache(async () => {
  const supabase = await createClient()
  const { data, error } = await supabase.from('rail_stations').select('id, name, latitude, longitude').order('name')
  if (error && !isMissing(error)) throw new Error(`Could not load the stations: ${error.message}`)
  return data ?? []
})

// All visible trains with their stops in travel order.
export const getTrains = cache(async () => {
  const supabase = await createClient()
  const { data, error } = await supabase.from('trains')
    .select('*, stops:train_stops (position, arrival, departure, station:rail_stations (id, name, latitude, longitude))')
    .eq('is_active', true)
    .order('number')
    .order('position', { referencedTable: 'train_stops' })
  if (error && !isMissing(error)) throw new Error(`Could not load the trains: ${error.message}`)
  return data ?? []
})

// The railway line through these stops with its length in km, or null when a part is unknown.
export function railRoute(stops) {
  const stations = stops.map(({ station }) => station).filter(hasPosition)
  let km = 0
  const line = []
  for (let index = 1; index < stations.length; index += 1) {
    const [a, b] = [stations[index - 1].id, stations[index].id]
    const part = railLines[a < b ? `${a}-${b}` : `${b}-${a}`]
    if (!part) return null
    km += part.km
    line.push(...(a < b ? part.line : part.line.toReversed()))
  }
  return line.length ? { km: Math.round(km), line } : null
}
