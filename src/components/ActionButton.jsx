'use client'

import { useState, useTransition } from 'react'

// Runs a server action that returns { error } when it fails. Set `confirm` to ask first,
// and `label` when the visible text alone is not clear.
export default function ActionButton({ action, confirm, danger = false, primary = false, label, children }) {
  const [error, setError] = useState(null)
  const [pending, startTransition] = useTransition()

  function handleClick() {
    if (confirm && !window.confirm(confirm)) return
    startTransition(async () => {
      const result = await action()
      setError(result?.error ?? null)
    })
  }

  return (
    <span>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-label={label}
        className={`btn btn-small ${danger ? 'btn-danger' : primary ? 'btn-primary' : 'btn-secondary'}`}
      >
        {children}
      </button>
      {error && <span role="alert" className="mt-1 block text-sm text-red-800">{error}</span>}
    </span>
  )
}
