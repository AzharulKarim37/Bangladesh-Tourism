'use client'

import { useRef, useState } from 'react'
import { setVisited } from '@/app/my-map/actions'
import { addVisitorPhoto } from '@/app/my-photos/actions'
import { shrinkPhoto } from '@/lib/shrink-photo'

const MAX_AT_ONCE = 5

// spots: [[id, name]]. district: { slug, name } when it can still be marked on My map.
export default function PhotoUpload({ destinationId, placeName, spots, district }) {
  const [photos, setPhotos] = useState([])
  const [spot, setSpot] = useState('')
  const [markVisited, setMarkVisited] = useState(true)
  const [message, setMessage] = useState(null)
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(null)
  const nextId = useRef(0)

  const change = (id, values) => setPhotos((all) => all.map((photo) => (photo.id === id ? { ...photo, ...values } : photo)))
  function remove(photo) {
    URL.revokeObjectURL(photo.preview)
    setPhotos((all) => all.filter(({ id }) => id !== photo.id))
  }

  async function choose(event) {
    const input = event.target
    const files = [...input.files]
    input.value = ''
    setMessage(null)
    const room = MAX_AT_ONCE - photos.length
    const problems = files.length > room ? [`You can send ${MAX_AT_ONCE} photos at a time.`] : []
    setBusy('Preparing the photos…')
    for (const original of files.slice(0, room)) {
      try {
        const file = await shrinkPhoto(original)
        nextId.current += 1
        const photo = { id: nextId.current, file, preview: URL.createObjectURL(file), caption: '', error: null }
        setPhotos((all) => [...all, photo])
      } catch {
        problems.push(`${original.name} could not be opened. Use a JPG, PNG or WebP photo.`)
      }
    }
    setBusy(null)
    setProblem(problems.join(' ') || null)
  }

  async function send(event) {
    event.preventDefault()
    setMessage(null)
    setProblem(null)
    let sent = 0
    for (const [index, photo] of photos.entries()) {
      setBusy(`Sending photo ${index + 1} of ${photos.length}…`)
      const data = new FormData()
      data.set('destination_id', destinationId)
      data.set('attraction_id', spot)
      data.set('caption', photo.caption)
      data.set('file', photo.file)
      const result = await addVisitorPhoto(data).catch(() => ({ error: 'This photo could not be sent. Check your connection and try again.' }))
      if (result?.error) change(photo.id, { error: result.error })
      else {
        sent += 1
        remove(photo)
      }
    }
    // A failure here must not hide that the photos were sent.
    if (sent && district && markVisited) await setVisited(district.slug, true).catch(() => null)
    setBusy(null)
    if (sent) setMessage(`Thank you! ${sent === 1 ? 'Your photo is' : `${sent} photos are`} waiting for approval.`)
  }

  return (
    <form onSubmit={send} className="panel space-y-4 p-4">
      <h3 className="font-semibold">Share your photos of {placeName}</h3>
      {message && <p role="status" className="rounded-xl bg-surface p-3 font-medium">{message}</p>}
      {problem && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{problem}</p>}
      {photos.length < MAX_AT_ONCE && (
        <div>
          <label htmlFor="visitor-files" className="mb-1 block text-sm font-medium">Choose up to {MAX_AT_ONCE} photos (JPG, PNG or WebP)</label>
          <input id="visitor-files" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={choose} disabled={busy !== null} className="w-full field" />
        </div>
      )}
      {photos.length > 0 && (
        <>
          <ul className="space-y-3">
            {photos.map((photo, index) => (
              <li key={photo.id} className="card flex flex-wrap items-center gap-3 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- a file that is not uploaded yet */}
                <img src={photo.preview} alt="" className="size-20 rounded-lg object-cover" />
                <div className="min-w-48 flex-1">
                  <label htmlFor={`caption-${photo.id}`} className="mb-1 block text-sm font-medium">What does photo {index + 1} show?</label>
                  <input
                    id={`caption-${photo.id}`} required maxLength={200} value={photo.caption} disabled={busy !== null} placeholder="Sunrise over the river"
                    onChange={(event) => change(photo.id, { caption: event.target.value, error: null })} className="w-full field"
                  />
                  {photo.error && <p role="alert" className="mt-1 text-sm text-red-800">{photo.error}</p>}
                </div>
                <button type="button" onClick={() => remove(photo)} disabled={busy !== null} aria-label={`Remove photo ${index + 1}`} className="btn btn-secondary btn-small">Remove</button>
              </li>
            ))}
          </ul>
          {spots.length > 0 && (
            <div>
              <label htmlFor="visitor-spot" className="mb-1 block text-sm font-medium">Where did you take them?</label>
              <select id="visitor-spot" value={spot} onChange={(event) => setSpot(event.target.value)} className="w-full field sm:w-72">
                <option value="">Somewhere in {placeName}</option>
                {spots.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </div>
          )}
          {district && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={markVisited} onChange={(event) => setMarkVisited(event.target.checked)} className="size-5 shrink-0 accent-bloom-600" />
              Also mark {district.name} district as visited on My map
            </label>
          )}
          <button disabled={busy !== null} className="btn btn-primary">Send for approval</button>
        </>
      )}
      {busy && <p role="status" className="text-sm font-medium">{busy}</p>}
      <p className="text-sm text-brand-900/75">Only share photos you took yourself, and ask people before you show their faces. An admin checks each photo first, and your name is shown with it.</p>
    </form>
  )
}
