import { accommodationTypes, className, formatDay, taka, takaRange, transportModes, travelStyles } from '@/lib/format'
import { percentText } from '@/lib/seasons'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

const labels = { checked: 'Real price', listed: 'Listed price', part: 'Partly estimated', estimate: 'Estimate', own: 'Set by the planner' }
const badgeColors = {
  checked: 'bg-brand-800 text-surface', own: 'bg-brand-800 text-surface', listed: 'bg-brand-100 text-brand-900', part: 'bg-sun-100', estimate: 'bg-sun-100',
}

function Line({ label, line, detail, group }) {
  return (
    <div className="grid grid-cols-[1fr_auto] gap-x-4 border-t border-brand-100 pt-3">
      <dt className="font-medium">{label}</dt>
      <dd className="font-medium">{line.names?.length === 0 ? 'Not added yet' : takaRange(line.range)}</dd>
      <dd className="col-span-2 text-sm text-brand-900/75">{line.status === 'own' ? group : detail}</dd>
      {line.names?.length !== 0 && (
        <dd className="col-span-2 mt-1 text-sm">
          <span className={`rounded-full px-2.5 py-0.5 font-medium ${badgeColors[line.status]}`}>{labels[line.status]}</span>
          {line.checked && <span className="ml-2 text-brand-900/75">checked {formatDay(line.checked)}</span>}
        </dd>
      )}
    </div>
  )
}

export default function BudgetSummary({ budget, start, days, travelers, transportMode, accommodationType, travelStyle, startDate, note }) {
  const { lines, total } = budget
  const changes = budget.changes.map(({ rule, nights }) => `${rule.name} ${percentText(rule.percent)} for ${plural(nights, 'night')}`).join(', ')
  const roomDetail = [
    `${plural(budget.nights, 'night')}, ${plural(budget.rooms, 'room')}.`,
    changes && `Includes ${changes}.`,
    !startDate && budget.canChange && 'Add the first day to include season and weekend prices.',
  ].filter(Boolean).join(' ')
  const group = `For the whole group of ${travelers}, all days`
  const people = `${plural(days, 'day')}, ${plural(travelers, 'traveler')}`
  const feeDetail = [
    lines.fees.names?.length > 0 && `${lines.fees.names.join(', ')}. Paid once.`,
    lines.fees.missing?.length > 0 && `Ask about entry fees at ${lines.fees.missing.join(', ')}.`,
  ].filter(Boolean).join(' ')
  return (
    <section className="panel p-4">
      <h2 className="text-lg font-semibold">{budget.fixed ? 'Trip budget' : 'Estimated budget'}</h2>
      <p className="mt-1 text-3xl font-bold">{takaRange(total)}</p>
      <p className="mb-4 text-sm text-brand-900/75">{takaRange(budget.perPerson)} per person, {travelStyles[travelStyle].toLowerCase()} style</p>
      <dl className="space-y-3">
        <Line label={transportModes[transportMode]} group={group} line={lines.transport} detail={`${className(transportMode, travelStyle)}. About ${budget.distance} km, from ${start.name} and back`} />
        {(budget.nights > 0 || lines.rooms.status === 'own') && <Line group={group} label={accommodationTypes[accommodationType]} line={lines.rooms} detail={roomDetail} />}
        <Line group={group} label="Food" line={lines.food} detail={people} />
        <Line group={group} label="Local travel" line={lines.local} detail={people} />
        <Line group={group} label="Entry fees and activities" line={lines.fees} detail={feeDetail} />
        {lines.other && <Line group={group} label="Other costs" line={lines.other} />}
      </dl>
      {note && <p className="mt-4 whitespace-pre-line break-words">{note}</p>}
      <p className="mt-4 rounded-lg bg-sun-100 p-3 text-sm">
        Take about 10% extra, {taka(Math.round(total[1] / 100) * 10)}, for things you cannot plan. It is not in the total.
      </p>
      {!budget.fixed && <p className="mt-3 text-sm text-brand-900/75">
        “Real price” was checked on the day shown. “Listed price” was entered by us, but not checked on a known day. The rest are estimates. The chosen transport may not serve every place.
      </p>}
    </section>
  )
}
