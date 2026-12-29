'use client'

import { useEffect, useState } from 'react'
import Icon from './Icon'

// Stays in the corner of a place page, until the question form itself is on screen.
export default function AskButton() {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    const form = document.getElementById('ask')
    if (!form) return
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting))
    observer.observe(form)
    return () => observer.disconnect()
  }, [])
  if (hidden) return null
  return (
    <a href="#ask" className="btn btn-primary fixed bottom-4 right-4 z-30 min-h-14 px-6 text-lg shadow-lift ring-4 ring-surface print:hidden sm:bottom-6 sm:right-6">
      <Icon name="question" className="size-6" />Ask us
    </a>
  )
}
