'use client'

import { useActionState } from 'react'

// fields: [{ name, label, type, autoComplete, hint }]
export default function AuthForm({ action, fields, next, submitLabel }) {
  const [state, formAction, pending] = useActionState(action, {})

  if (state.notice) return <p role="status" className="rounded-xl bg-brand-50 p-3 text-brand-900">{state.notice}</p>

  return (
    <form action={formAction} noValidate className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {fields.map(({ name, label, type, autoComplete, hint }) => {
        const fieldError = state.fields?.[name]?.[0]
        const note = fieldError || hint
        return (
          <div key={name}>
            <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
            <input
              id={name}
              name={name}
              type={type}
              autoComplete={autoComplete}
              defaultValue={state.values?.[name]}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={note ? `${name}-note` : undefined}
              className="w-full field"
            />
            {note && (
              <p id={`${name}-note`} className={`mt-1 text-sm ${fieldError ? 'text-red-800' : 'text-brand-900/75'}`}>{note}</p>
            )}
          </div>
        )
      })}
      <button
        disabled={pending}
        className="btn btn-primary w-full"
      >
        {pending ? 'Please wait…' : submitLabel}
      </button>
    </form>
  )
}
