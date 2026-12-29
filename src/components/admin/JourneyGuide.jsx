import Icon from '../Icon'

function Part({ number, title, who, stops, children, dark }) {
  return (
    <li className={`rounded-2xl p-5 ${dark ? 'bg-[#ffb627] text-[#06252c]' : 'bg-[#083a45] text-white'}`}>
      <p className="text-sm font-semibold">Part {number}: {who}</p>
      <h2 className={`mt-1 text-xl font-bold ${dark ? 'text-[#06252c]' : 'text-white'}`}>{title}</h2>
      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
        {stops.map(([icon, name], index) => (
          <span key={name} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden="true">→</span>}<Icon name={icon} className="size-5" />{name}
          </span>
        ))}
      </p>
      <p className="mt-3">{children}</p>
    </li>
  )
}

// The top of the page: which part of a journey the website adds, and which part the admin adds.
export default function JourneyGuide() {
  return (
    <header className="rounded-3xl bg-[#0f6674] p-5 text-white shadow-lift sm:p-8">
      <h1 className="text-3xl font-bold text-white sm:text-4xl">Journey routes</h1>
      <p className="mt-2 max-w-2xl text-lg">Every journey has two parts. You add only the second one. Example: from Sylhet to Abua Para.</p>
      <ol className="mt-5 grid gap-4 lg:grid-cols-2">
        <Part number={1} who="the website adds this" title="City to city" stops={[['pin', 'Sylhet'], ['train', 'Chattogram'], ['bus', 'Bandarban']]}>
          Found by itself from the saved trains and buses. When nothing goes straight to the city, two trips are joined, as here.
        </Part>
        <Part dark number={2} who="you add this" title="Local route" stops={[['pin', 'Bandarban'], ['bus', 'Thanchi'], ['local', 'Abua Para']]}>
          The last part, from the nearest big city to the destination. You add it once, and it works for visitors from every town.
        </Part>
      </ol>
    </header>
  )
}

const needs = [
  ['The city', 'The last big city before the destination, such as Sylhet for Jaflong. It is not the visitor’s home town.'],
  ['How people reach that city', 'By bus, train, flight or launch. This must be a real connection: Bandarban has no railway, so choose bus.'],
  ['The exact starting point', 'The station or bus stand where visitors get off, such as Sylhet railway station.'],
  ['Each vehicle after that', 'Where it goes, its fare and its travel time. You add these as steps, after the route is saved.'],
]

export function RouteNeeds() {
  return (
    <div className="mb-4 rounded-2xl bg-brand-50 p-4 sm:p-5">
      <h3 className="font-bold">What you need to know first</h3>
      <ul className="mt-3 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {needs.map(([title, text]) => (
          <li key={title} className="flex gap-3">
            <Icon name="check" className="mt-0.5 size-5 text-brand-800" />
            <span><strong className="block">{title}</strong><span className="text-sm">{text}</span></span>
          </li>
        ))}
      </ul>
    </div>
  )
}
