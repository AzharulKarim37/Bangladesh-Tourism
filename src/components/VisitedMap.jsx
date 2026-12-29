'use client'

import { useState, useTransition } from 'react'
import { setVisited } from '@/app/my-map/actions'
import { districts, mapSize } from '@/lib/districts'
import { divisions } from '@/lib/format'

const totalArea = districts.reduce((sum, district) => sum + district.km2, 0)

// Never shows 100% before everything is visited, or 0% after the first visit.
function percent(part, whole) {
  if (part === 0 || part === whole) return part === 0 ? 0 : 100
  return Math.min(99, Math.max(1, Math.round((part / whole) * 100)))
}

function Bar({ value, label }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-brand-200">
      <div className="h-full rounded-full bg-sun-500 transition-[width]" style={{ width: `${value}%` }} />
    </div>
  )
}

export default function VisitedMap({ initial }) {
  const [visited, setVisitedSet] = useState(() => new Set(initial))
  const [pointed, setPointed] = useState(null)
  const [error, setError] = useState(null)
  const [, startTransition] = useTransition()

  const mark = (slug, value) => setVisitedSet((current) => {
    const next = new Set(current)
    if (value) next.add(slug)
    else next.delete(slug)
    return next
  })

  // The map changes at once, and changes back if saving fails.
  function toggle(slug) {
    const value = !visited.has(slug)
    mark(slug, value)
    setError(null)
    startTransition(async () => {
      const result = await setVisited(slug, value).catch(() => ({ error: 'This change could not be saved. Check your connection.' }))
      if (result?.error) {
        mark(slug, !value)
        setError(result.error)
      }
    })
  }

  const done = districts.filter((district) => visited.has(district.slug))
  const share = percent(done.length, districts.length)
  const areaShare = percent(done.reduce((sum, district) => sum + district.km2, 0), totalArea)
  const shown = districts.find((district) => district.slug === pointed)

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section aria-label="Map" className="panel p-4">
        <p className="mb-2 min-h-6 text-center font-semibold">
          {shown ? `${shown.name}: ${visited.has(shown.slug) ? 'visited' : 'not visited yet'}` : 'Click a district you have visited'}
        </p>
        {/* The checkboxes next to the map do the same for keyboards and screen readers. */}
        <svg viewBox={`0 0 ${mapSize.width} ${mapSize.height}`} aria-hidden="true" className="mx-auto max-h-[80vh] w-full" onPointerLeave={() => setPointed(null)}>
          {districts.map(({ slug, name, path }) => (
            <path
              key={slug}
              d={path}
              data-district={slug}
              onClick={() => { setPointed(slug); toggle(slug) }}
              onPointerEnter={() => setPointed(slug)}
              strokeWidth="1.2"
              strokeLinejoin="round"
              className={`cursor-pointer stroke-brand-600 transition-colors ${visited.has(slug) ? 'fill-sun-400 hover:fill-sun-300' : 'fill-surface hover:fill-brand-200'}`}
            >
              <title>{name}</title>
            </path>
          ))}
        </svg>
        <p className="mt-2 text-xs text-brand-900/75">
          Borders: Bangladesh Bureau of Statistics and OCHA, through{' '}
          <a href="https://www.geoboundaries.org" className="underline">geoBoundaries</a> (CC BY 3.0 IGO), simplified.
        </p>
      </section>

      <div>
        <section aria-label="Your progress" className="mb-6">
          <p aria-live="polite">
            <span className="block text-6xl font-bold text-bloom-600">{share}%</span>
            <span className="text-lg font-semibold">of Bangladesh visited: {done.length} of {districts.length} districts</span>
          </p>
          <div className="my-3"><Bar value={share} label="Districts visited" /></div>
          <p className="text-sm text-brand-900/75">These districts cover {areaShare}% of the country&apos;s area.</p>
        </section>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}

        <h2 className="mb-2 text-lg font-semibold">Districts by division</h2>
        <div className="space-y-2">
          {Object.entries(divisions).map(([division, divisionName]) => {
            const inside = districts.filter((district) => district.division === division)
            const count = inside.filter((district) => visited.has(district.slug)).length
            return (
              <details key={division} className="card p-3">
                <summary className="cursor-pointer">
                  <span className="font-semibold">{divisionName}</span>{' '}
                  <span className="text-sm">{count} of {inside.length}</span>
                  <span className="mt-2 block"><Bar value={percent(count, inside.length)} label={divisionName} /></span>
                </summary>
                <ul className="mt-3 grid gap-x-4 sm:grid-cols-2">
                  {inside.map(({ slug, name }) => (
                    <li key={slug}>
                      <label className="flex min-h-9 cursor-pointer items-center gap-2">
                        <input type="checkbox" name={slug} checked={visited.has(slug)} onChange={() => toggle(slug)} className="size-5 accent-bloom-600" />
                        {name}
                      </label>
                    </li>
                  ))}
                </ul>
              </details>
            )
          })}
        </div>
      </div>
    </div>
  )
}
