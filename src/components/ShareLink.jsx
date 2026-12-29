'use client'

import { useRef, useState } from 'react'

export default function ShareLink({ url, title }) {
  const field = useRef(null)
  const [message, setMessage] = useState('')

  async function copy() {
    field.current.select()
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copied.')
    } catch {
      setMessage('The link is selected. Press Ctrl+C to copy it.')
    }
  }

  return (
    <div>
      <label htmlFor="share-link" className="mb-1 block text-sm font-medium">Private link</label>
      <div className="flex flex-wrap gap-2">
        <input id="share-link" ref={field} readOnly value={url} onFocus={(event) => event.target.select()} className="field min-w-0 flex-1 basis-60" />
        <button type="button" onClick={copy} className="btn btn-primary">Copy link</button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${title}: ${url}`)}`}
          target="_blank" rel="noreferrer" className="btn btn-secondary"
        >
          Send on WhatsApp
        </a>
      </div>
      <p role="status" className="mt-1 min-h-5 text-sm text-brand-900/75">{message}</p>
    </div>
  )
}
