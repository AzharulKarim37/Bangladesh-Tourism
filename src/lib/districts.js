// Borders and land areas of the 64 districts, simplified for a small map.
// Source: Bangladesh Bureau of Statistics and OCHA, through geoBoundaries (CC BY 3.0 IGO).
import map from '@/data/districts.json'
import { startOptions } from './starts'

const names = Object.fromEntries(startOptions)

export const mapSize = { width: map.width, height: map.height }
export const districts = map.districts.map((district) => ({ ...district, name: names[district.slug] }))
export const isDistrict = (slug) => districts.some((district) => district.slug === slug)

// Other common spellings, because admins type the district of a destination by hand.
const spellings = {
  barisal: 'barishal', bogra: 'bogura', chittagong: 'chattogram', comilla: 'cumilla', jessore: 'jashore',
  jhalokathi: 'jhalokati', maulvibazar: 'moulvibazar', netrokona: 'netrakona', nawabganj: 'chapainawabganj',
  khagrachari: 'khagrachhari', laxmipur: 'lakshmipur',
}

export function districtSlug(name) {
  const key = name.toLowerCase().replace(/[^a-z]/g, '')
  return spellings[key] ?? key
}
