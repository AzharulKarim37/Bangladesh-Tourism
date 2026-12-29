import 'server-only'
import { today } from './booking-rules'

const DAYS = 7
const TIMEOUT_MS = 4000
const CACHE_SECONDS = 3600

// WMO weather codes: the first entry whose limit is not below the code applies.
const descriptions = [
  [0, 'Clear'], [2, 'Partly cloudy'], [3, 'Cloudy'], [48, 'Fog'], [57, 'Drizzle'], [67, 'Rain'],
  [77, 'Snow'], [82, 'Rain showers'], [86, 'Snow showers'], [99, 'Thunderstorm'],
]
const describe = (code) => descriptions.find(([limit]) => code <= limit)?.[1] ?? 'Unknown'

// Forecast from Open-Meteo as [{ date, description, high, low, rainChance }], starting today.
// Returns null when the service cannot be reached.
export async function getForecast({ latitude, longitude }) {
  // The dates are part of the address, so a forecast cached yesterday is never shown today.
  const start = today()
  const end = new Date(Date.parse(start) + (DAYS - 1) * 86_400_000).toISOString().slice(0, 10)
  const query = new URLSearchParams({
    latitude, longitude, start_date: start, end_date: end, timezone: 'Asia/Dhaka',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
  })
  try {
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: CACHE_SECONDS },
    })
    if (!response.ok) throw new Error(`Status ${response.status}`)
    const { daily } = await response.json()
    return daily.time.map((date, index) => ({
      date,
      description: describe(daily.weather_code[index]),
      high: Math.round(daily.temperature_2m_max[index]),
      low: Math.round(daily.temperature_2m_min[index]),
      rainChance: daily.precipitation_probability_max[index],
    }))
  } catch (error) {
    console.error('The weather service is not available:', error.message)
    return null
  }
}
