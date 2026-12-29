import Icon from './Icon'

const kinds = [
  [/wi-?fi|internet/i, 'wifi'], [/pool|swim|bath|shower|water|geyser/i, 'water'], [/air ?con|\ba\/?c\b|cool/i, 'snow'], [/restaurant|breakfast|food|dining|meal|kitchen/i, 'food'],
  [/park|car|pick-?up|transport/i, 'car'], [/view|balcony|window/i, 'photo'], [/garden|tree|nature/i, 'forest'], [/beach|sea/i, 'beach'], [/bed/i, 'bed'], [/guest|family/i, 'users'], [/phone|reception|24/i, 'phone'],
]
export const facilityIcon = (name) => kinds.find(([pattern]) => pattern.test(name))?.[1] ?? 'check'

// Short facts with a drawing: ["Free Wi-Fi", "Swimming pool"].
export default function Facilities({ names, large = false }) {
  return (
    <ul className={large ? 'grid gap-3 sm:grid-cols-2' : 'flex flex-wrap gap-2 text-sm'}>
      {names.map((name, index) => (
        <li key={index} className={`flex min-w-0 items-center ${large ? 'gap-3 rounded-2xl border border-brand-100 p-3 font-medium' : 'gap-1.5 rounded-full bg-brand-50 px-3 py-1'}`}>
          {large ? <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon name={facilityIcon(name)} /></span> : <Icon name={facilityIcon(name)} className="size-4" />}
          <span className="min-w-0 break-words">{name}</span>
        </li>
      ))}
    </ul>
  )
}
