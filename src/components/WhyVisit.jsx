import Icon from './Icon'
import { readReasons } from '@/lib/why-visit'

// Short reasons to choose this place. Shows nothing until an admin has written some.
export default function WhyVisit({ place }) {
  const reasons = readReasons(place.why_visit)
  if (reasons.length === 0) return null
  return (
    <section id="why-visit" className="mt-10 scroll-mt-14">
      <h2 className="mb-4 text-2xl font-bold">Why visit {place.name}?</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {reasons.map(({ title, text }, index) => (
          <li key={index} className={`flex gap-4 rounded-2xl bg-brand-50 p-5 ${reasons.length % 2 && index === reasons.length - 1 ? 'sm:col-span-2' : ''}`}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sun-400 text-ink"><Icon name="star" /></span>
            <div className="min-w-0 break-words">
              {title && <h3 className="text-lg font-bold">{title}</h3>}
              <p className="leading-relaxed">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
