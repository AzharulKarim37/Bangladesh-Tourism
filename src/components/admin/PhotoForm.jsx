'use client'

import { startTransition, useEffect, useRef, useState } from 'react'
import { shrinkPhoto } from '@/lib/shrink-photo'

const inputClass = 'w-full field'
const count = (number) => `${number} photo${number === 1 ? '' : 's'}`

// Uploads one or more photos of a destination or a hotel. Each is made smaller first, without hidden details such as where it was taken.
// upload: the server action. parts: [[id, name]] of the spots or rooms a photo can show, sent as `partName`.
export default function PhotoForm({ upload, parts, partName, partLabel, wholeLabel }) {
  const [photos, setPhotos] = useState([]) // [{ key, name, file, preview, problem }]
  const [busy, setBusy] = useState(null)
  const [message, setMessage] = useState(null) // { text, problem }
  const form = useRef(null)
  const previews = useRef([])

  useEffect(() => () => previews.current.forEach((url) => URL.revokeObjectURL(url)), [])

  async function choose(event) {
    const input = event.target
    const files = [...input.files]
    input.value = '' // The originals never stay in the form.
    if (!files.length) return
    const refused = []
    setMessage(null)
    for (const [index, original] of files.entries()) {
      setBusy(`Preparing photo ${index + 1} of ${files.length}…`)
      try {
        const file = await shrinkPhoto(original)
        const preview = URL.createObjectURL(file)
        previews.current.push(preview)
        setPhotos((list) => [...list, { key: crypto.randomUUID(), name: original.name, file, preview }])
      } catch {
        refused.push(original.name)
      }
    }
    setBusy(null)
    if (refused.length) setMessage({ problem: true, text: `${refused.join(', ')} could not be opened. Use JPG, PNG or WebP photos.` })
  }

  // One request for each photo, because all of them together would be too large.
  async function send(event) {
    event.preventDefault()
    const fields = new FormData(form.current)
    const failed = []
    setMessage(null)
    for (const [index, photo] of photos.entries()) {
      setBusy(`Uploading photo ${index + 1} of ${photos.length}…`)
      const data = new FormData()
      data.set('file', photo.file)
      data.set('alt_text', fields.get(`alt-${photo.key}`)?.trim() || fields.get('alt_text'))
      data.set('credit', fields.get('credit'))
      if (fields.get(partName)) data.set(partName, fields.get(partName))
      let problem
      try {
        const result = await upload({}, data)
        problem = Object.values(result.fields ?? {})[0]?.[0] ?? result.error
      } catch {
        problem = 'The photo could not be sent. Check your connection and try again.'
      }
      if (problem) failed.push({ ...photo, problem })
    }
    const added = photos.length - failed.length
    startTransition(() => {
      setBusy(null)
      setPhotos(failed)
      if (failed.length === 0) form.current.reset()
      setMessage(failed.length
        ? { problem: true, text: `${added ? `${count(added)} added. ` : ''}${count(failed.length)} could not be added: ${failed[0].problem}` }
        : { text: added === 1 ? 'Photo added.' : `${count(added)} added.` })
    })
  }

  const status = busy ?? (photos.length === 1 ? `${photos[0].name} is ready.` : photos.length ? `${count(photos.length)} are ready.` : 'You can choose several at once. We make them smaller and remove hidden details, such as where they were taken.')
  return (
    <form ref={form} onSubmit={send} className="grid gap-4 card p-4 sm:grid-cols-2">
      <h3 className="text-lg font-bold sm:col-span-2">Add photos</h3>
      {message && <p role={message.problem ? 'alert' : 'status'} className={`rounded-xl p-3 text-sm sm:col-span-2 ${message.problem ? 'bg-red-50 text-red-800' : 'bg-brand-50 text-brand-900'}`}>{message.text}</p>}
      <div className="sm:col-span-2">
        <label htmlFor="photo-file" className="mb-1 block text-sm font-medium">Photos (JPG, PNG or WebP)</label>
        <input
          id="photo-file" type="file" accept="image/jpeg,image/png,image/webp" multiple required={photos.length === 0} disabled={Boolean(busy)}
          onChange={choose} aria-describedby="photo-file-status" className={inputClass}
        />
        <p id="photo-file-status" role="status" className="mt-1 text-sm text-brand-900/75">{status}</p>
      </div>
      <div>
        <label htmlFor="photo-alt" className="mb-1 block text-sm font-medium">What the {photos.length > 1 ? 'photos show' : 'photo shows'}</label>
        <input id="photo-alt" name="alt_text" required maxLength={200} className={inputClass} />
      </div>
      <div>
        <label htmlFor="photo-credit" className="mb-1 block text-sm font-medium">Photographer or source (optional)</label>
        <input id="photo-credit" name="credit" maxLength={200} className={inputClass} />
      </div>
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-3">
          {photos.map((photo) => (
            <li key={photo.key} className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- A local preview, not a photo from the website. */}
              <img src={photo.preview} alt="" className="aspect-[3/2] w-full rounded-xl object-cover" />
              {photos.length > 1 && (
                <input name={`alt-${photo.key}`} maxLength={200} aria-label={`Own text for ${photo.name} (optional)`} placeholder="Own text (optional)" className={`${inputClass} text-sm`} />
              )}
              <button type="button" disabled={Boolean(busy)} onClick={() => setPhotos((list) => list.filter(({ key }) => key !== photo.key))} aria-label={`Leave out ${photo.name}`} className="btn btn-secondary btn-small">Leave out</button>
            </li>
          ))}
        </ul>
      )}
      {parts.length > 0 && (
        <div className="sm:col-span-2">
          <label htmlFor="photo-spot" className="mb-1 block text-sm font-medium">{partLabel} in {photos.length > 1 ? 'these photos' : 'this photo'}</label>
          <select id="photo-spot" name={partName} defaultValue="" className={inputClass}>
            <option value="">{wholeLabel}</option>
            {parts.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
      )}
      <p className="text-sm text-brand-900/75 sm:col-span-2">Only upload photos you took or have permission to use.</p>
      <div className="sm:col-span-2">
        <button disabled={Boolean(busy)} className="btn btn-primary">{busy ? 'Please wait…' : photos.length > 1 ? `Upload ${photos.length} photos` : 'Upload photo'}</button>
      </div>
    </form>
  )
}
