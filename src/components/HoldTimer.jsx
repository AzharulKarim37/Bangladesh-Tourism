'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Icon from './Icon'

// Counts down until an unpaid room is given free. seconds: left when the page was made. until: the same moment as text.
export default function HoldTimer({ seconds, until }) {
  const router = useRouter()
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    const end = Date.now() + seconds * 1000
    const timer = setInterval(() => {
      const now = Math.max(0, Math.round((end - Date.now()) / 1000))
      setLeft(now)
      if (now === 0) { clearInterval(timer); router.refresh() }
    }, 1000)
    return () => clearInterval(timer)
  }, [seconds, router])
  return (
    <p className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-sun-400 p-4 font-medium text-ink">
      <Icon name="clock" />
      <span>Your room is not booked yet. Pay the first half before {until}.</span>
      {left < 3600 && <strong aria-hidden="true" className="ml-auto text-2xl tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</strong>}
    </p>
  )
}
