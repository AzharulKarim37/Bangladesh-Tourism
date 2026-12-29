// How season, holidays and weekends change room prices. No database access.

const DAY_MS = 24 * 60 * 60 * 1000
const WEEKEND_NIGHTS = [4, 5] // Thursday and Friday, before the days off
const LOWEST_CHANGE = -90

export const ruleKinds = { dates: 'Between two dates', weekend: 'Weekend (Thursday and Friday nights)' }

const time = (date) => Date.parse(`${date}T00:00:00Z`)
const monthDay = (date) => date.slice(5)

// "2027-01-31", or null for anything that is not a real date.
export function readDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return null
  const day = new Date(time(value))
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value) ? value : null
}

export const addDays = (date, days) => new Date(time(date) + days * DAY_MS).toISOString().slice(0, 10)

function covers({ first_day: first, last_day: last, every_year: yearly }, date) {
  if (!yearly) return date >= first && date <= last
  const [from, to, day] = [first, last, date].map(monthDay)
  // A period such as 15 December to 31 January goes over the new year.
  return first.slice(0, 4) === last.slice(0, 4) ? day >= from && day <= to : day >= from || day <= to
}

const lengthOf = (rule) => time(rule.last_day) - time(rule.first_day)
const general = (rule) => (rule.destination_id === null ? 1 : 0) // rules of the place itself come first

// The rules that count for a night at a place: at most one period and one weekend rule.
// Of two periods the shorter one counts, so that Eid wins from a whole season.
export function rulesForNight(rules, placeId, date) {
  const here = rules.filter((rule) => rule.destination_id === null || rule.destination_id === placeId)
  const period = here.filter((rule) => rule.kind === 'dates' && covers(rule, date))
    .toSorted((a, b) => lengthOf(a) - lengthOf(b) || general(a) - general(b))[0]
  const weekend = WEEKEND_NIGHTS.includes(new Date(time(date)).getUTCDay())
    ? here.filter((rule) => rule.kind === 'weekend').toSorted((a, b) => general(a) - general(b))[0]
    : undefined
  return [period, weekend].filter((rule) => rule?.percent)
}

// The changes are added together.
export const totalChange = (rules) => Math.max(LOWEST_CHANGE, rules.reduce((sum, rule) => sum + rule.percent, 0))

export const percentText = (percent) => `${percent > 0 ? '+' : '−'}${Math.abs(percent)}%`

const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
export function ruleDays({ kind, first_day: first, last_day: last, every_year: yearly }) {
  if (kind === 'weekend') return 'Thursday and Friday nights'
  return `${shortDate.format(time(first))} to ${(yearly ? shortDate : fullDate).format(time(last))}`
}

// What visitors should know about a place: its rules that are not over yet, without a general weekend
// rule that the place replaces with its own.
export function rulesOfPlace(rules, placeId, today) {
  const here = rules.filter((rule) => rule.percent !== 0 && (rule.destination_id === null || rule.destination_id === placeId))
  const ownWeekend = rules.some((rule) => rule.kind === 'weekend' && rule.destination_id === placeId)
  return here.filter((rule) => (rule.kind === 'weekend' ? !ownWeekend || rule.destination_id === placeId : rule.every_year || rule.last_day >= today))
}
