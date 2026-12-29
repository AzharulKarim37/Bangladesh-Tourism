import Map from './Map'
import { stepModes } from '@/lib/format'
import { getRoadLine } from '@/lib/roads'
import { railRoute } from '@/lib/trains'

const RAIL = '#1d6fd8'
const ROAD = '#c81e5b'
const OTHER = '#7a4bc2'
const colorOf = (mode) => ({ train: RAIL, flight: OTHER, launch: OTHER, boat: OTHER }[mode] ?? ROAD)
const isRoad = (mode) => colorOf(mode) === ROAD

// The chosen journey on a map. Stops without a position are passed over.
export default async function JourneyMap({ journey, start, place }) {
  const lines = []
  const points = [{ id: 'start', name: start.name, latitude: journey.start[0], longitude: journey.start[1], label: start.name }]
  let from = journey.start
  let road = [from]
  const roads = []
  const endRoad = () => { if (road.length > 1) roads.push(road) }

  journey.steps.forEach((step, index) => {
    if (!step.toPoint) return
    if (isRoad(step.mode)) road.push(step.toPoint)
    else {
      endRoad()
      const rail = step.ride && railRoute(step.ride.stops.slice(step.ride.start, step.ride.end + 1))
      lines.push({ positions: rail?.line ?? [from, step.toPoint], color: colorOf(step.mode), dashed: !rail })
      road = [step.toPoint]
    }
    from = step.toPoint
    if (index < journey.steps.length - 1) points.push({ id: index, name: step.to, latitude: from[0], longitude: from[1], number: index + 1, note: stepModes[step.mode] })
  })
  endRoad()
  points.push({ id: 'place', name: place.name, latitude: place.latitude, longitude: place.longitude, label: place.name })

  const answers = await Promise.all(roads.map((stops) => getRoadLine(stops.map(([latitude, longitude]) => ({ latitude, longitude })))))
  answers.forEach((answer, index) => {
    if (!answer) lines.push({ positions: roads[index], color: ROAD, dashed: true })
    else lines.push({ positions: answer.line, color: ROAD }, ...answer.gaps.map((gap) => ({ positions: gap, color: ROAD, dashed: true })))
  })

  const used = [[RAIL, 'Train'], [ROAD, 'Road'], [OTHER, 'Air or water']].filter(([color]) => lines.some((line) => line.color === color))
  return (
    <>
      <div className="isolate h-80 lg:h-96 overflow-hidden card"><Map points={points} lines={lines} maxZoom={14} /></div>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {used.map(([color, label]) => (
          <span key={color}><span aria-hidden="true" style={{ background: color }} className="mr-1.5 inline-block h-1.5 w-6 rounded-full align-middle" />{label}</span>
        ))}
        {lines.some(({ dashed }) => dashed) && <span className="text-brand-900/75">Dashed parts are not exact.</span>}
      </p>
    </>
  )
}
