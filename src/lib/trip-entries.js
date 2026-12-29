// The schedule of a trip: what happens on each day, and what it costs. No database access.

// Each kind of entry, with its icon and the budget line its cost belongs to.
export const entryKinds = {
  travel: { label: 'Long journey', icon: 'route', cost: 'transport' },
  local: { label: 'Local ride', icon: 'rickshaw', cost: 'local' },
  sight: { label: 'Sightseeing', icon: 'pin', cost: 'fees' },
  activity: { label: 'Activity', icon: 'boat', cost: 'fees' },
  food: { label: 'Food', icon: 'food', cost: 'food' },
  stay: { label: 'Hotel', icon: 'bed', cost: 'rooms' },
  other: { label: 'Other', icon: 'flag', cost: 'other' },
}

export const costLines = {
  transport: 'Transport there and back', rooms: 'Hotel or resort', food: 'Food', local: 'Local travel',
  fees: 'Entry fees and activities', other: 'Other costs',
}

export const entryFields = [
  { name: 'kind', label: 'What is it?', type: 'select', options: Object.entries(entryKinds).map(([kind, { label }]) => [kind, label]) },
  { name: 'start_time', label: 'Time (optional)', type: 'time', hint: 'Without a time, it comes after the others' },
  { name: 'title', label: 'Title', wide: true, maxLength: 120, placeholder: 'Boat ride to the zero point' },
  { name: 'details', label: 'Details (optional)', type: 'textarea', rows: 3, maxLength: 1000, placeholder: 'Where to meet, what to order, how long it takes…' },
  { name: 'cost_bdt', label: 'Cost for the whole group, in taka (optional)', type: 'number', min: 0 },
  { name: 'link', label: 'Link (optional)', type: 'url', maxLength: 500, placeholder: 'https://', hint: 'Such as the hotel website or a place on Google Maps' },
]

export const detailFields = [
  { name: 'plan_intro', label: 'Introduction (optional)', type: 'textarea', maxLength: 2000, placeholder: 'What makes this trip special' },
  { name: 'plan_bring', label: 'What to bring (optional)', type: 'textarea', maxLength: 2000, hint: 'One thing on each line' },
  { name: 'plan_notes', label: 'Good to know (optional)', type: 'textarea', maxLength: 2000, hint: 'Safety, permits, phone numbers of a guide or driver' },
]

export const readLines = (text) => (text ?? '').split('\n').map((line) => line.trim()).filter(Boolean)

// Entries with a time first, in that order, then the others as they were added.
export const entriesOfDay = (entries, day) => entries.filter((entry) => entry.day_number === day)
  .sort((a, b) => (a.start_time ?? '99').localeCompare(b.start_time ?? '99') || a.id - b.id)

export function formatTime(time) {
  const [hours, minutes] = time.split(':')
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`
}

// What the schedule adds up to for each budget line, as { transport: 1200 }.
export function scheduleCosts(entries) {
  const sums = {}
  for (const { kind, cost_bdt: cost } of entries) {
    if (cost !== null) sums[entryKinds[kind].cost] = (sums[entryKinds[kind].cost] ?? 0) + cost
  }
  return sums
}

const FIRST_HOUR = 9 // Sightseeing starts,
const LAST_HOUR = 17 // and no new sight is started after this.
const SIGHT_HOURS = 2
const LUNCH = [12, 15]
const DEPARTURE = 7
const NEAR_KM = 40 // A shorter way is a local ride.

const clock = (hour) => {
  const minutes = Math.round(Math.min(hour, 23) * 2) * 30 // To the next half hour, and always on the same day.
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

// First ideas for the days that have no schedule yet, from what we know about the places and the roads.
// What does not fit after a long journey moves to the next day. The last day ends with the way home.
// stops: from placedStops(), each place with full `attractions`. km(from, to): the distance by road. hours(km): the travel time.
// foodsOf(place): the names of its famous food.
export function suggestEntries({ start, stops, days, entries, km, hours, foodsOf }) {
  const suggestions = []
  const seen = new Set() // Spots, and places whose food was suggested.
  let here = start

  for (let day = 1; day <= days; day++) {
    const busy = entries.some((entry) => entry.day_number === day)
    const arrivals = stops.filter((stop) => stop.day === day).map((stop) => stop.place)
    const add = (hour, kind, title, details = null) => {
      if (!busy) suggestions.push({ day_number: day, start_time: clock(hour), kind, title: title.slice(0, 120), details })
    }
    let now = DEPARTURE
    let lunchDone = false

    const travel = (to, title) => {
      const distance = km(here, to)
      if (distance > 1) {
        const time = Math.max(1, Math.round(hours(distance)))
        add(now, distance < NEAR_KM ? 'local' : 'travel', title, `About ${Math.round(distance)} km by road, around ${time} ${time === 1 ? 'hour' : 'hours'}`)
        now += hours(distance)
      }
      here = to
    }
    const lunch = (place, earliest = LUNCH[0]) => {
      const foods = foodsOf(place)
      if (lunchDone || seen.has(place.id) || foods.length === 0 || now < earliest || now >= LUNCH[1]) return
      lunchDone = true
      seen.add(place.id)
      add(Math.max(now, 13), 'food', `Try the food of ${place.name}`, foods.join(', ').slice(0, 1000))
      now = Math.max(now, 13) + 1
    }

    // On the last day there is only time for sights if the way home is short.
    const wayHome = day === days ? hours(km(arrivals.at(-1) ?? here, start)) : 0
    for (const place of arrivals.length ? arrivals : [here].filter((place) => place !== start)) {
      if (place.id !== here.id) travel(place, `Travel from ${here.name} to ${place.name}`)
      now = Math.max(now, FIRST_HOUR)
      for (const spot of place.attractions) {
        lunch(place)
        if (now + wayHome > LAST_HOUR + 1 || now > LAST_HOUR) break
        if (seen.has(`spot-${spot.id}`)) continue
        if (!busy) seen.add(`spot-${spot.id}`)
        const facts = [spot.description, spot.opening_hours && `Open: ${spot.opening_hours}`, spot.entry_fee && `Entry: ${spot.entry_fee}`]
        add(now, 'sight', spot.name, facts.filter(Boolean).join('\n').slice(0, 1000) || null)
        now += SIGHT_HOURS
      }
      lunch(place, wayHome > SIGHT_HOURS ? LUNCH[0] : 0)
    }
    if (here === start) continue
    if (day < days) add(Math.max(now, 20), 'stay', `Night in ${here.name}`)
    else travel(start, `Travel back to ${start.name}`)
  }
  return suggestions
}
