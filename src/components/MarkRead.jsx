'use client'

import { useEffect } from 'react'
import { markRead } from '@/app/questions/actions'

export const READ_EVENT = 'question-read'

// Clears the notification once the user has the answer in front of them, and tells the navbar.
export default function MarkRead({ id }) {
  useEffect(() => {
    markRead(id).then(() => window.dispatchEvent(new Event(READ_EVENT)), () => {})
  }, [id])
  return null
}
