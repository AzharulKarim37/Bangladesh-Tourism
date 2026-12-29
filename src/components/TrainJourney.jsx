import Link from 'next/link'
import Map from './Map'
import { roadCost } from '@/lib/budget'
import { distanceKm } from '@/lib/explore'
import { taka } from '@/lib/format'
import { getRoadLine } from '@/lib/roads'
import { formatDistance, hasPosition } from '@/lib/stays'
import { formatMinutes, searchTrains } from '@/lib/train-search'
import { railRoute } from '@/lib/trains'

const RAIL = '#1d6fd8'
const ROAD = '#c81e5b'
const LOCAL_KM = 30

// The map of one train ride and how to continue from its last station.
export default async function TrainJourney({ result, target, trains, date }) {
  const { train, stops, start, end } = result
  const ride = stops.slice(start, end + 1)
  const from = stops[start].station
  const last = stops[end].station
  const rail = railRoute(ride)
  const wholeTrain = railRoute(stops)

  const onward = result.remaining > 0.3
  const road = onward ? await getRoadLine([last, target]) : null
  const roadKm = road?.km ?? (onward ? distanceKm(last, target) * 1.3 : 0)
  const nextTrain = onward && searchTrains(trains, last, target, date).some((next) => next.remaining < result.remaining / 2)

  const position = ({ latitude, longitude }) => [latitude, longitude]
  const straight = ride.map(({ station }) => station).filter(hasPosition).map(position)
  const lines = [
    wholeTrain && { positions: wholeTrain.line, color: RAIL, weight: 3, opacity: 0.35 },
    { positions: rail?.line ?? straight, color: RAIL, dashed: !rail },
    ...(road ? [{ positions: road.line, color: ROAD }, ...road.gaps.map((gap) => ({ positions: gap, color: ROAD, dashed: true }))] : []),
    onward && !road && { positions: [position(last), position(target)], color: ROAD, dashed: true },
  ].filter(Boolean)
  const time = (stop) => formatMinutes(stop.leaves ?? stop.arrives)
  const points = [
    ...ride.slice(1, -1).filter(({ station }) => hasPosition(station)).map((stop) => ({ ...stop.station, note: `${train.name} stops at ${time(stop)}` })),
    ...[ride[0], ride.at(-1)].filter(({ station }) => hasPosition(station)).map((stop) => ({ ...stop.station, id: `end-${stop.station.id}`, label: stop.station.name, note: time(stop) })),
    ...(onward ? [{ id: 'target', name: target.name, latitude: target.latitude, longitude: target.longitude, highlight: true, note: 'Your destination' }] : []),
  ]

  return (
    <section aria-label="Route" className="mb-6">
      <h2 className="mb-2 text-2xl font-bold">{train.name} to {last.name}</h2>
      <div className="isolate h-96 overflow-hidden card"><Map points={points} lines={lines} maxZoom={13} /></div>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <span><span aria-hidden="true" style={{ background: RAIL }} className="mr-1.5 inline-block h-1.5 w-6 rounded-full align-middle" />By train{rail && <>: <strong>{rail.km} km</strong></>}</span>
        {onward && <span><span aria-hidden="true" style={{ background: ROAD }} className="mr-1.5 inline-block h-1.5 w-6 rounded-full align-middle" />By road: <strong>{road ? '' : 'about '}{formatDistance(roadKm)}</strong></span>}
        <span className="text-brand-900/75">The pale line is the rest of this train’s route.</span>
      </p>

      {onward ? (
        <div className="mt-4 panel p-4">
          <h3 className="font-semibold">From {last.name} station to {target.name}</h3>
          <p className="mt-1">The train takes you to {last.name}. The last {formatDistance(roadKm)} {nextTrain ? 'can be by another train or by road' : 'are by road'}:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {nextTrain && <li><Link href={`/trains?from=${last.id}&to=${target.value}&date=${date}`} className="btn btn-soft btn-small">See trains from {last.name}</Link></li>}
            {roadKm <= LOCAL_KM && <li>CNG or auto-rickshaw: agree on the fare before you leave</li>}
            {roadKm > 5 && <li>Bus: about {taka(roadCost('bus', roadKm))} per person, where a bus runs</li>}
            <li>Hired car: about {taka(roadCost('car', roadKm))} for up to 4 people</li>
          </ul>
          <p className="mt-2 text-sm text-brand-900/75">These costs are rough estimates.{!road && ' The road route is not available right now, so the distance is estimated.'}</p>
          {target.slug && <Link href={`/destinations/${target.slug}`} className="btn btn-soft btn-small mt-3">About {target.name}</Link>}
        </div>
      ) : <p className="mt-3">This train goes all the way to {target.name}.</p>}
    </section>
  )
}
