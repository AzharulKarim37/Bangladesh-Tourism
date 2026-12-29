'use client'

import { useLayoutEffect } from 'react'

function toggleTheme() {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem('theme', theme)
  } catch {
    // Storage can be blocked. The theme then lasts until the page is reloaded.
  }
}

// CSS picks the icon, so the server doesn't need to know the theme.
export default function ThemeToggle() {
  // Development reloads can clear the theme that the script in the layout set, so set it again.
  useLayoutEffect(() => {
    if (document.documentElement.dataset.theme) return
    let theme
    try {
      theme = localStorage.getItem('theme')
    } catch {
      // Storage can be blocked.
    }
    document.documentElement.dataset.theme = theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  }, [])

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch between light and dark mode"
      title="Light or dark mode"
      className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-brand-900 transition-colors hover:bg-brand-50"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 dark:hidden" fill="currentColor">
        <path d="M20.5 14.6A8.8 8.8 0 0 1 9.4 3.5a8.8 8.8 0 1 0 11.1 11.1Z" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="hidden size-5 dark:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="4.5" fill="currentColor" />
        <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
      </svg>
    </button>
  )
}
