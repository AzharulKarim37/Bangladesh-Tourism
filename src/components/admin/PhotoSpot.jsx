'use client'

import { useActionState } from 'react'
import SubmitButton from '../SubmitButton'
import { savePhotoSpot } from '@/app/admin/actions'

// Says which spot an uploaded photo shows. spots: [[id, name]]
export default function PhotoSpot({ image, spots }) {
  const [state, action] = useActionState(savePhotoSpot.bind(null, image.id), {})
  const id = `photo-spot-${image.id}`
  return (
    <form action={action} className="mt-3">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">Spot in this photo</label>
      <div className="flex gap-2">
        <select key={image.attraction_id} id={id} name="attraction_id" defaultValue={image.attraction_id ?? ''} className="min-w-0 flex-1 field">
          <option value="">The whole destination</option>
          {spots.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
        <SubmitButton>Save</SubmitButton>
      </div>
      {state.error && <p role="alert" className="mt-1 text-sm text-red-800">{state.error}</p>}
      {state.notice && <p role="status" className="mt-1 text-sm">{state.notice}</p>}
    </form>
  )
}
