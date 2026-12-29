'use client'

import { useActionState } from 'react'
import SubmitButton from '../SubmitButton'
import { setTransportStatus } from '@/app/admin/transport/actions'
import { transportStatuses } from '@/lib/format'

const controlClass = 'w-full field'

export default function TransportStatusForm({ id, status, note }) {
  const [state, action] = useActionState(setTransportStatus.bind(null, id), {})
  const problem = state.fields?.status?.[0] ?? state.fields?.status_note?.[0] ?? state.error
  const values = state.values ?? { status, status_note: note ?? '' }

  return (
    // The key also changes with the saved values, so the form always shows what is stored.
    <form key={`${state.stamp}-${status}-${note}`} action={action} className="grid items-end gap-3 sm:grid-cols-[10rem_1fr_auto]">
      <div>
        <label htmlFor={`status-${id}`} className="mb-1 block text-sm font-medium">Status</label>
        <select id={`status-${id}`} name="status" defaultValue={values.status} className={controlClass}>
          {Object.entries(transportStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`status-note-${id}`} className="mb-1 block text-sm font-medium">Reason for a delay or cancellation (optional)</label>
        <input id={`status-note-${id}`} name="status_note" maxLength={255} defaultValue={values.status_note} className={controlClass} />
      </div>
      <SubmitButton variant="secondary">Save</SubmitButton>
      {problem && <p role="alert" className="text-sm text-red-800 sm:col-span-3">{problem}</p>}
      {state.notice && <p role="status" className="text-sm text-brand-800 sm:col-span-3">{state.notice}</p>}
    </form>
  )
}
