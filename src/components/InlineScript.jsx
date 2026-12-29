'use client'

// A script that runs while the browser first reads the page. In the browser React must not see
// it as a real script, or it shows a warning during development, so the type changes there.
export default function InlineScript({ html }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
