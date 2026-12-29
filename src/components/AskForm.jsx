'use client'

import { useActionState, useState } from 'react'
import { Field } from './DataForm'
import SubmitButton from './SubmitButton'

// The message, and what an admin needs to know to prepare a trip plan.
function AskFields({ idPrefix, label, placeholder, planLabel, planFields, values, errors = {} }) {
  const [wantsPlan, setWantsPlan] = useState(values.wants_plan === 'on')
  const show = (field) => (
    <Field key={field.name} field={field} id={`${idPrefix}-${field.name}`} value={values[field.name]} error={errors[field.name]?.[0]} />
  )
  return (
    <>
      {show({ name: 'body', label, type: 'textarea', maxLength: 2000, placeholder })}
      <label className="flex items-start gap-3 rounded-xl bg-brand-50 p-4 font-medium sm:col-span-2">
        <input
          type="checkbox" name="wants_plan" checked={wantsPlan} onChange={(event) => setWantsPlan(event.target.checked)}
          className="mt-1 size-4 shrink-0"
        />
        <span>
          {planLabel}
          <span className="block text-sm font-normal text-brand-900/75">We send you the days, the places, a map and an estimated budget.</span>
        </span>
      </label>
      {wantsPlan && planFields.map(show)}
    </>
  )
}

export default function AskForm({ action, idPrefix, values = {}, submitLabel, ...fields }) {
  const [state, formAction] = useActionState(action, {})
  return (
    <form key={state.stamp} action={formAction} noValidate className="grid gap-4 sm:grid-cols-2">
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800 sm:col-span-2">{state.error}</p>}
      {state.notice && <p role="status" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-900 sm:col-span-2">{state.notice}</p>}
      <AskFields {...fields} idPrefix={idPrefix} values={state.values ?? values} errors={state.fields} />
      <div className="sm:col-span-2"><SubmitButton>{submitLabel}</SubmitButton></div>
    </form>
  )
}
