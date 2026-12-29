'use client'

import { useActionState } from 'react'
import SubmitButton from '../SubmitButton'
import { decideBooking } from '@/app/admin/bookings/actions'

export default function BookingDecision({ kind, id, status, note, canConfirm }) {
  const [state, action] = useActionState(decideBooking.bind(null, kind, id), {})
  const problem = state.fields?.admin_note?.[0] ?? state.error
  const inputId = `note-${kind}-${id}`

  return (
    <form key={state.stamp} action={action} className="mt-3">
      {problem && <p role="alert" className="mb-2 text-sm text-red-800">{problem}</p>}
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium">Message to the user (optional)</label>
      <input id={inputId} name="admin_note" maxLength={255} defaultValue={state.values?.admin_note ?? note ?? ''} className="mb-3 w-full field" />
      <div className="flex gap-3">
        {status !== 'confirmed' && canConfirm && <SubmitButton name="status" value="confirmed">Confirm</SubmitButton>}
        {status !== 'rejected' && <SubmitButton name="status" value="rejected" variant="secondary">Decline</SubmitButton>}
      </div>
    </form>
  )
}
