'use client'

import { useActionState } from 'react'
import PhotoInput from './PhotoInput'
import SubmitButton from './SubmitButton'
import { submitStory } from '@/app/stories/actions'

const inputClass = 'w-full field'

function Field({ name, label, error, children }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
      {children({ id: name, name, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${name}-error` : undefined, className: inputClass })}
      {error && <p id={`${name}-error`} className="mt-1 text-sm text-red-800">{error}</p>}
    </div>
  )
}

// places: [[id, name]]
export default function StoryForm({ places }) {
  const [state, action] = useActionState(submitStory, {})
  const { values = {}, fields = {} } = state

  return (
    <form key={state.stamp} action={action} className="space-y-4">
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      <Field name="title" label="Title" error={fields.title?.[0]}>
        {(props) => <input {...props} required maxLength={160} defaultValue={values.title} />}
      </Field>
      <Field name="destination_id" label="Destination (optional)" error={fields.destination_id?.[0]}>
        {(props) => (
          <select {...props} defaultValue={values.destination_id ?? ''}>
            <option value="">Not about one place</option>
            {places.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        )}
      </Field>
      <Field name="body" label="Your story" error={fields.body?.[0]}>
        {(props) => <textarea {...props} required minLength={50} maxLength={20000} rows={12} defaultValue={values.body} />}
      </Field>
      <div>
        <PhotoInput id="file" label="Photo, optional" />
        {fields.file && <p role="alert" className="mt-1 text-sm text-red-800">{fields.file[0]}</p>}
        {state.stamp && !fields.file && <p className="mt-1 text-sm text-brand-900/75">If you chose a photo, please choose it again.</p>}
      </div>
      <Field name="image_alt" label="What the photo shows (needed if you add one)" error={fields.image_alt?.[0]}>
        {(props) => <input {...props} maxLength={200} defaultValue={values.image_alt} />}
      </Field>
      <p className="text-sm text-brand-900/75">Only use photos you took or have permission to use. An admin checks each story before it is published.</p>
      <SubmitButton>Submit story</SubmitButton>
    </form>
  )
}
