'use client'

import { useRef, useState } from 'react'
import { shrinkPhoto } from '@/lib/shrink-photo'

// Replaces the chosen photo with a smaller copy, without hidden details such as where it was taken.
export default function PhotoInput({ id, label, required = false }) {
  const latest = useRef(0)
  const [status, setStatus] = useState(null)

  async function prepare(event) {
    const input = event.target
    const [original] = input.files
    latest.current += 1
    const turn = latest.current
    input.setCustomValidity('')
    setStatus(null)
    if (!original) return

    // The original never stays in the form. The message below stops the form from being sent too early.
    input.value = ''
    input.setCustomValidity('Wait until the photo is ready')
    setStatus({ text: 'Preparing the photo…' })
    let result
    try {
      const chosen = new DataTransfer()
      chosen.items.add(await shrinkPhoto(original))
      result = { files: chosen.files, text: `${original.name} is ready.` }
    } catch {
      result = { problem: true, text: `${original.name} could not be opened. Use a JPG, PNG or WebP photo.` }
    }
    if (turn !== latest.current) return // Another photo was chosen meanwhile.
    if (result.files) input.files = result.files
    input.setCustomValidity('')
    setStatus(result)
  }

  return (
    <>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label} (JPG, PNG or WebP)</label>
      <input
        id={id} name="file" type="file" accept="image/jpeg,image/png,image/webp" required={required} onChange={prepare}
        aria-describedby={`${id}-status`} className="w-full field"
      />
      <p id={`${id}-status`} role="status" className={`mt-1 text-sm ${status?.problem ? 'text-red-800' : 'text-brand-900/75'}`}>
        {status?.text ?? 'We make it smaller and remove hidden details, such as where it was taken.'}
      </p>
    </>
  )
}
