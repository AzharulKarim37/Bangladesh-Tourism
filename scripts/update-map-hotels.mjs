// Downloads the hotels of Bangladesh from OpenStreetMap into src/data/map-hotels.json.
// Run it now and then to get new hotels: npm run update-hotels
import { writeFileSync } from 'node:fs'
import { HOTEL_KINDS, isClearlyAHotel, readHotels } from '../src/lib/map-hotel.mjs'

// Sales offices in Dhaka of hotels that are somewhere else.
const OFFICES = ['node-11977795991', 'node-11977802035']

const query = `[out:json][timeout:75];area["ISO3166-1"="BD"][admin_level=2]->.bd;
(nwr["tourism"~"^(${HOTEL_KINDS})$"]["name"](area.bd);nwr["building"="hotel"]["name"](area.bd);nwr["leisure"="resort"]["name"](area.bd););out center tags;`

const response = await fetch('https://overpass-api.de/api/interpreter', {
  method: 'POST',
  headers: { 'User-Agent': 'tourism-trip-planner' },
  body: new URLSearchParams({ data: query }),
  signal: AbortSignal.timeout(90_000),
})
if (!response.ok) throw new Error(`The map service answered with status ${response.status}. Try again in a few minutes.`)
const { elements, remark } = await response.json()
// A cut-off answer must not replace a good file.
if (remark || elements.length < 1000) throw new Error(`The answer is not complete (${elements.length} places). Try again in a few minutes.`)

// Website links on the map are often old, and some now open gambling sites, so they are not used.
// Checked links are in src/data/hotel-websites.json.
// Empty details are left out to keep the file small.
const lines = readHotels(elements)
  .filter((hotel) => isClearlyAHotel(hotel) && !OFFICES.includes(hotel.id))
  .map((hotel) => ({ ...hotel, website: '' }))
  .sort((a, b) => a.id.localeCompare(b.id))
  .map((hotel) => JSON.stringify(Object.fromEntries(Object.entries(hotel).filter(([, value]) => value !== '' && value !== null))))
writeFileSync(new URL('../src/data/map-hotels.json', import.meta.url), `[\n${lines.join(',\n')}\n]\n`)
console.log(`Saved ${lines.length} hotels.`)
