'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'

const PickerMap = dynamic(() => import('./PickerMap'), { ssr: false, loading: () => <p className="p-4 text-sm">Loading map…</p> })

const BANGLADESH = [23.7, 90.35]

// Fills the latitude and longitude fields of the same form with a click on a map.
export default function LocationPicker({ idPrefix, center }) {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState(null)
  const inputs = () => ['latitude', 'longitude'].map((name) => document.getElementById(`${idPrefix}-${name}`))

  function toggle() {
    const typed = inputs().map((input) => input.value.trim())
    setPicked(typed.every((value) => value && Number.isFinite(Number(value))) ? typed.map(Number) : null)
    setOpen(!open)
  }

  function pick(position) {
    setPicked(position)
    inputs().forEach((input, index) => { input.value = position[index].toFixed(6) })
  }

  const start = picked ?? (center ? [center.latitude, center.longitude] : BANGLADESH)
  return (
    <div className="sm:col-span-2">
      <button type="button" onClick={toggle} aria-expanded={open} className="btn btn-soft btn-small">
        {open ? 'Close the map' : 'Choose the location on a map'}
      </button>
      {open && (
        <>
          <p className="my-2 text-sm text-brand-900/75">Zoom in, then click the exact place. This fills in latitude and longitude.</p>
          <div className="isolate h-80 overflow-hidden card">
            <PickerMap center={start} zoom={picked ? 16 : center ? 13 : 7} picked={picked} onPick={pick} />
          </div>
        </>
      )}
    </div>
  )
}
