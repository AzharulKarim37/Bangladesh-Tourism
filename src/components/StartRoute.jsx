'use client'

import { useState } from 'react'
import RoadMap from './RoadMap'
import { START_COOKIE, findStart, startOptions } from '@/lib/starts'

const ONE_YEAR = 365 * 24 * 60 * 60

// Lets a visitor choose a town and see the road from there. The choice is remembered for other pages.
export default function StartRoute({ place, initialStart }) {
  const [slug, setSlug] = useState(initialStart ?? '')
  const start = slug && findStart(slug)

  function choose(event) {
    setSlug(event.target.value)
    document.cookie = `${START_COOKIE}=${event.target.value}; path=/; max-age=${ONE_YEAR}; samesite=lax`
  }

  return (
    <div className="mb-6">
      <label htmlFor="route-start" className="mb-1 block text-sm font-medium">Where will you start?</label>
      <select id="route-start" value={slug} onChange={choose} className="mb-4 w-full field sm:w-72">
        <option value="" disabled>Choose a town</option>
        {startOptions.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
      {start && (
        <section aria-label={`Route from ${start.name} to ${place.name}`}>
          <RoadMap
            url={`/destinations/${place.slug}/road?from=${slug}`}
            points={[{ ...start, note: 'Start' }, { id: 'place', ...place, highlight: true }]}
            className="h-80"
          />
        </section>
      )}
    </div>
  )
}
