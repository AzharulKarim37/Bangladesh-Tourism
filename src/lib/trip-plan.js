// Rules for ordering the places in a trip. No database access.

const inOrder = (a, b) => a.day_number - b.day_number || a.position - b.position || a.id - b.id

export const sortItems = (items) => [...items].sort(inOrder)

export const nextPosition = (items, day) => Math.max(0, ...items.filter((item) => item.day_number === day).map((item) => item.position)) + 1

// Moves one place a step earlier or later. At the edge of a day it goes to the neighbouring day.
// Returns only the rows that changed, as { id, day_number, position }.
export function moveItem(items, id, direction, days) {
  const byDay = Array.from({ length: days }, (_, index) => sortItems(items).filter((item) => item.day_number === index + 1))
  const day = byDay.findIndex((list) => list.some((item) => item.id === id))
  if (day === -1) return []

  const list = byDay[day]
  const from = list.findIndex((item) => item.id === id)
  const to = from + (direction === 'earlier' ? -1 : 1)
  const [item] = list.splice(from, 1)
  if (to >= 0 && to <= list.length) list.splice(to, 0, item)
  else if (to < 0 && day > 0) byDay[day - 1].push(item)
  else if (to > list.length && day < days - 1) byDay[day + 1].unshift(item)
  else return []

  return byDay.flatMap((dayItems, dayIndex) => dayItems
    .map((row, index) => ({ row, id: row.id, day_number: dayIndex + 1, position: index + 1 }))
    .filter(({ row, day_number, position }) => row.day_number !== day_number || row.position !== position)
    .map(({ id: rowId, day_number, position }) => ({ id: rowId, day_number, position })))
}
