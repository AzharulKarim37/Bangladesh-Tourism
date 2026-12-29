'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { nightsBetween } from './booking-rules'
import { formatDay } from './format'
import { MAX_AHEAD, MAX_STAY } from './rooms'
import { addDays } from './seasons'

const same = (days) => days

// The days a visitor picks on the calendar of a hotel, and the free rooms of the months they look at.
// days: from getAvailability() for the months in loaded. count: how many rooms are needed.
// fixedCheckIn: only the last day can change. adjust: changes the free rooms, for a booking that already has some.
export default function useStay({ hotelId, days, loaded, initial, roomId, count, today, fixedCheckIn = false, adjust = same }) {
  const [dates, setDates] = useState(initial)
  const [month, setMonth] = useState(((fixedCheckIn ? initial.checkOut : initial.checkIn) ?? today).slice(0, 7))
  const [months, setMonths] = useState(() => Object.fromEntries(loaded.map((name) => [name, days.filter(({ day }) => day.startsWith(name))])))
  const [hint, setHint] = useState(null)
  const [failed, setFailed] = useState(false)
  const asked = useRef(new Set(loaded))
  const { checkIn, checkOut } = dates
  const last = addDays(today, MAX_AHEAD)

  // The months on screen and of the stay. Months that were not loaded yet are fetched once.
  useEffect(() => {
    const needed = new Set([month])
    for (let day = checkIn; checkOut && day < checkOut; day = addDays(day, 1)) needed.add(day.slice(0, 7))
    for (const name of needed) {
      if (asked.current.has(name) || name < today.slice(0, 7)) continue
      asked.current.add(name)
      fetch(`/hotels/${hotelId}/days?month=${name}`)
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error('not available'))))
        .then((found) => { setMonths((all) => ({ ...all, [name]: found })); setFailed(false) })
        .catch(() => { asked.current.delete(name); setFailed(true) })
    }
  }, [month, checkIn, checkOut, hotelId, failed, today])

  const known = useMemo(() => adjust(Object.values(months).flat()), [months, adjust])
  const roomDays = useMemo(() => new Map(known.filter(({ room_id: id }) => id === roomId).map((entry) => [entry.day, entry])), [known, roomId])

  function pick(date) {
    setHint(null)
    const isFull = (day) => day >= today && (roomDays.get(day)?.free ?? 0) < count
    if (!fixedCheckIn && (!checkIn || checkOut || date <= checkIn)) {
      if (isFull(date)) return setHint(`${formatDay(date)} is not available. Choose a green day.`)
      return setDates({ checkIn: date, checkOut: null })
    }
    if (date <= checkIn) return setHint('Choose a day after check-in.')
    if (nightsBetween(checkIn, date) > MAX_STAY) return setHint(`You can book at most ${MAX_STAY} nights.`)
    for (let day = checkIn; day < date; day = addDays(day, 1)) {
      if (isFull(day)) return setHint(`${formatDay(day)} is not available, so check out on that day or earlier.`)
    }
    setDates({ checkIn, checkOut: date })
  }
  function setNights(value) {
    setHint(null)
    const out = addDays(checkIn, value)
    setDates({ checkIn, checkOut: out > last ? last : out })
  }

  return {
    checkIn, checkOut, nights: checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0, known, hint, setHint, pick, setNights,
    clear: () => { setHint(null); setDates({ checkIn: null, checkOut: null }) },
    calendar: { month, onMonth: setMonth, days: months[month] && roomDays, rooms: count, today, last, checkIn, checkOut, onPick: pick },
    failed: failed && !months[month],
    maxNights: checkIn ? Math.min(MAX_STAY, nightsBetween(checkIn, last)) : MAX_STAY,
  }
}
