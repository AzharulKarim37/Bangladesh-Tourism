'use client'

import { useEffect, useState } from 'react'

// Links to the parts of a long page. The part on screen is marked, and the bar stays below the navbar.
// sections: [[id, label, highlight]]. A highlighted link is a yellow button.
export default function SectionNav({ sections }) {
  const [current, setCurrent] = useState(sections[0][0])

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const passed = sections.filter(([id]) => document.getElementById(id)?.getBoundingClientRect().top < 180)
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4
      setCurrent(atEnd ? sections.at(-1)[0] : (passed.at(-1) ?? sections[0])[0])
    }
    const schedule = () => { frame ||= requestAnimationFrame(update) }
    schedule()
    addEventListener('scroll', schedule, { passive: true })
    return () => {
      removeEventListener('scroll', schedule)
      cancelAnimationFrame(frame)
    }
  }, [sections])

  return (
    <nav aria-label="On this page" className="bleed sticky top-16 z-30 mt-6 border-y border-brand-100 bg-surface print:hidden">
      <ul className="wrap flex gap-1 overflow-x-auto">
        {sections.map(([id, label, highlight]) => (
          <li key={id} className="flex shrink-0 items-center">
            <a
              href={`#${id}`} aria-current={current === id ? 'location' : undefined}
              className={highlight
                ? 'btn btn-primary btn-small mx-2 focus-visible:-outline-offset-3'
                : 'flex min-h-12 items-center border-b-2 border-transparent px-3 font-medium text-brand-900/75 hover:text-brand-950 focus-visible:-outline-offset-3 aria-[current=location]:border-bloom-600 aria-[current=location]:text-brand-950'}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
