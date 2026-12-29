'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import Icon from '../Icon'
import { isCurrent } from '../NavLink'

// Related pages sit together, with a thin line between the groups.
const groups = [
  [['/admin', 'Dashboard', 'grid'], ['/admin/questions', 'Questions', 'question']],
  [['/admin/bookings', 'Bookings', 'calendar'], ['/admin/reviews', 'Reviews', 'star'], ['/admin/photos', 'Photos', 'photo'], ['/admin/stories', 'Stories', 'book']],
  [
    ['/admin/destinations', 'Destinations', 'pin'], ['/admin/hotels', 'Hotels', 'bed'], ['/admin/partners', 'Partner hotels', 'heart'], ['/admin/seasons', 'Season prices', 'money'],
    ['/admin/categories', 'Categories', 'tag'], ['/admin/travel-info', 'Travel info', 'phone'],
  ],
  [['/admin/journeys', 'Journeys', 'route'], ['/admin/buses', 'Buses', 'bus'], ['/admin/trains', 'Trains', 'train'], ['/admin/transport', 'Transport', 'car']],
  [['/admin/users', 'Users', 'users'], ['/admin/site', 'Site details', 'flag']],
]

// The menu beside every admin page. Below the xl width, a button opens it.
export default function AdminMenu() {
  const pathname = usePathname()
  const [openAt, setOpenAt] = useState(null) // the page it was opened on, so choosing another page closes it
  const open = openAt === pathname
  const isHere = (href) => isCurrent(pathname, { href, exact: href === '/admin' })
  const here = groups.flat().find(([href]) => isHere(href))

  return (
    <nav aria-label="Admin" className="rounded-3xl bg-[#083a45] p-2 text-white shadow-lift xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:self-start xl:overflow-y-auto xl:p-3">
      <button type="button" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpenAt(open ? null : pathname)} className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 font-semibold focus-visible:outline-white xl:hidden">
        <Icon name={open ? 'close' : 'menu'} />Admin menu{here && <span className="ml-auto rounded-full bg-sun-400 px-3 py-0.5 text-sm text-ink">{here[1]}</span>}
      </button>
      <div id="admin-menu" className={`${open ? 'grid' : 'hidden'} gap-x-4 p-1 min-[26rem]:grid-cols-2 md:grid-cols-3 xl:block xl:p-0`}>
        {groups.map((links) => (
          <ul key={links[0][0]} className="border-t border-white/15 py-2 xl:first:border-t-0 xl:first:pt-0 xl:last:pb-0">
            {links.map(([href, label, icon]) => (
              <li key={href}>
                <Link
                  href={href} aria-current={isHere(href) ? 'page' : undefined}
                  className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium text-white transition-colors hover:bg-white/10 focus-visible:-outline-offset-3 focus-visible:outline-white aria-[current=page]:bg-sun-400 aria-[current=page]:font-semibold aria-[current=page]:text-ink xl:min-h-9"
                >
                  <Icon name={icon} className="size-5 shrink-0" />{label}
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </nav>
  )
}
