'use client'

import { useEffect, useState } from 'react'
import Map from './Map'

const position = ({ latitude, longitude }) => [latitude, longitude]

// Draws the road through the points, in this order. `url` returns the road line.
// `roundTrip` means that the road also goes back to the first point.
export default function RoadMap({ url, points, roundTrip = false, maxZoom, className }) {
  // `road` belongs to the order it was loaded for, so an old line is never drawn for a new order.
  const order = points.map((point) => position(point).join()).join(';')
  const [road, setRoad] = useState({ order: null })
  const current = road.order === order ? road : null

  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { signal: controller.signal, cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : {}))
      .catch(() => ({}))
      .then((result) => { if (!controller.signal.aborted) setRoad({ ...result, order }) })
    return () => controller.abort()
  }, [url, order])

  let lines = []
  if (current?.line) lines = [{ positions: current.line }, ...current.gaps.map((positions) => ({ positions, dashed: true }))]
  else if (current) lines = [{ positions: (roundTrip ? [...points, points[0]] : points).map(position), dashed: true }]

  return (
    <>
      <div className={`isolate overflow-hidden card ${className}`}>
        <Map points={points} lines={lines} maxZoom={maxZoom} />
      </div>
      <p role="status" className="mt-2 text-sm text-brand-900/75">
        {!current && 'Finding the route by road…'}
        {current?.line && (
          <>
            <strong>{current.km} km</strong> by road and ferry{roundTrip && ', there and back'}.{' '}
            {current.gaps.length > 0 && 'Dashed parts have no road on the map, so ask locally. '}
            Routes by <a href="https://project-osrm.org/" className="underline">OSRM</a>, using OpenStreetMap data.
          </>
        )}
        {current && !current.line && 'The road route is not available right now, so the map shows straight lines.'}
      </p>
    </>
  )
}
