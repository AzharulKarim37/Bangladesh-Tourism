'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const styles = {
  // In the navbar and its menus, and in the admin menu.
  menu: 'rounded-lg px-3 text-brand-900 hover:bg-brand-50 aria-[current=page]:bg-brand-50 aria-[current=page]:font-semibold aria-[current=page]:text-bloom-600',
  // The pages of one section, above their content.
  tab: 'rounded-full px-4 text-brand-900 hover:bg-brand-100 aria-[current=page]:bg-surface aria-[current=page]:font-semibold aria-[current=page]:shadow-card',
}

// Whether an address belongs to a menu link.
// `also` is another address of the same section, and `exact` leaves out the pages below href.
export function isCurrent(pathname, { href, also, exact = false }) {
  const within = (path) => pathname === path || pathname.startsWith(`${path}/`)
  return pathname === href || (!exact && within(href)) || (also ? within(also) : false)
}

export default function NavLink({ href, also, exact, variant = 'menu', onClick, children }) {
  const current = isCurrent(usePathname(), { href, also, exact })
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
      className={`inline-flex min-h-10 items-center gap-2.5 py-1.5 font-medium transition-colors ${styles[variant]}`}
    >
      {children}
    </Link>
  )
}
