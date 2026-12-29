'use client'

import { Fragment, useActionState } from 'react'
import SubmitButton from './SubmitButton'
import LocationPicker from './admin/LocationPicker'

const inputClass = 'w-full field'

export function Field({ field, id, value, error }) {
  const { name, label, type = 'text', options, hint, wide, required, ...rest } = field
  const note = error || hint
  const props = {
    id, name, 'aria-invalid': Boolean(error), 'aria-required': required, 'aria-describedby': note ? `${id}-note` : undefined, className: inputClass, ...rest,
  }

  if (type === 'checkbox') {
    return (
      <label className="flex items-center gap-2 self-end py-2 font-medium">
        <input type="checkbox" name={name} defaultChecked={Boolean(value)} className="size-4" />{label}
      </label>
    )
  }
  return (
    <div className={wide || type === 'textarea' ? 'sm:col-span-2' : undefined}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}{required && <span className="ml-2 rounded-full bg-sun-400 px-2 py-0.5 text-xs font-semibold text-ink">Required</span>}</label>
      {type === 'textarea' && <textarea rows={4} {...props} defaultValue={value ?? ''} />}
      {type === 'select' && (
        <select {...props} defaultValue={value ?? ''}>
          <option value="">Choose…</option>
          {options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
        </select>
      )}
      {type !== 'textarea' && type !== 'select' && <input type={type} {...props} defaultValue={value ?? ''} />}
      {note && <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-red-800' : 'text-brand-900/75'}`}>{note}</p>}
    </div>
  )
}

// Splits the fields at every { heading, about }.
function toSections(fields) {
  const sections = [{ fields: [] }]
  for (const field of fields) {
    if (field.heading) sections.push({ ...field, fields: [] })
    else sections.at(-1).fields.push(field)
  }
  return sections.filter((section) => section.fields.length)
}

// fields: [{ name, label, type, options, hint, wide, required }]. A { heading, about } starts a section. Forms with a latitude also get a map, opened at `center`.
// idPrefix keeps ids unique when a page has several forms.
export default function DataForm({ action, fields, values = {}, idPrefix, center, submitLabel = 'Save' }) {
  const [state, formAction] = useActionState(action, {})
  const shown = state.values ?? values
  const controls = (list) => list.map((field) => (
    <Fragment key={field.name}>
      <Field field={field} id={`${idPrefix}-${field.name}`} value={shown[field.name]} error={state.fields?.[field.name]?.[0]} />
      {field.name === 'longitude' && <LocationPicker idPrefix={idPrefix} center={center} />}
    </Fragment>
  ))

  return (
    <form key={state.stamp} action={formAction} noValidate className="grid gap-4 sm:grid-cols-2">
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800 sm:col-span-2">{state.error}</p>}
      {state.notice && <p role="status" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-900 sm:col-span-2">{state.notice}</p>}
      {toSections(fields).map(({ heading, about, fields: list }, index) => (heading ? (
        <div key={heading} role="group" aria-labelledby={`${idPrefix}-section-${index}`} className="grid gap-4 rounded-2xl border border-brand-200 p-4 sm:col-span-2 sm:grid-cols-2 sm:p-5">
          <div className="sm:col-span-2">
            <h4 id={`${idPrefix}-section-${index}`} className="font-bold">{heading}</h4>
            {about && <p className="mt-0.5 text-sm">{about}</p>}
          </div>
          {controls(list)}
        </div>
      ) : <Fragment key="plain">{controls(list)}</Fragment>))}
      <div className="sm:col-span-2"><SubmitButton>{submitLabel}</SubmitButton></div>
    </form>
  )
}
