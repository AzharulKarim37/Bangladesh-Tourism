import { getForecast } from '@/lib/weather'

const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

export default async function Weather({ place }) {
  const forecast = await getForecast(place)
  if (!forecast) return <p>The forecast is not available right now.</p>
  return (
    <>
      <ul className="relative flex gap-2 overflow-x-auto pb-1">
        {forecast.map(({ date, description, high, low, rainChance }, index) => (
          <li key={date} className="w-28 shrink-0 rounded-xl bg-brand-50 p-3 text-sm sm:w-auto sm:flex-1 sm:basis-0">
            <p className="font-semibold">{index === 0 ? 'Today' : dayFormat.format(new Date(`${date}T00:00:00Z`))}</p>
            <p className="mt-1 text-lg font-bold"><span className="sr-only">High </span>{high}° <span className="text-base font-normal text-brand-900/75"><span className="sr-only">low </span>{low}°</span></p>
            {rainChance !== null && <p>Rain {rainChance}%</p>}
            <p className="mt-1 break-words text-brand-900/75">{description}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-brand-900/75">
        Temperatures in °C. Weather data by <a href="https://open-meteo.com/" className="underline">Open-Meteo.com</a>
      </p>
    </>
  )
}
