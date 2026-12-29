'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { READ_EVENT } from './MarkRead'
import NavLink, { isCurrent } from './NavLink'
import ThemeToggle from './ThemeToggle'
import { logout } from '@/app/auth/actions'

const groups = [
  ['Explore', [
    { href: '/', label: 'Destinations', icon: 'pin', exact: true, also: '/destinations' },
    { href: '/hotels', label: 'Partner hotels', icon: 'bed' },
    { href: '/recommendations', label: 'For you', icon: 'star' },
    { href: '/gallery', label: 'Gallery', icon: 'photo' },
    { href: '/stories', label: 'Stories', icon: 'book' },
  ]],
  ['Getting around', [
    { href: '/journey', label: 'Journey planner', icon: 'route' },
    { href: '/buses', label: 'Buses', icon: 'bus' },
    { href: '/trains', label: 'Trains', icon: 'train' },
    { href: '/transport', label: 'All transport', icon: 'car' },
  ]],
  ['Plan', [
    { href: '/trips', label: 'My trips', icon: 'flag' },
    { href: '/budget', label: 'Budget', icon: 'money' },
    { href: '/travel-tips', label: 'Travel tips', icon: 'phone' },
  ]],
]
const accountLinks = [
  { href: '/questions', label: 'My questions', icon: 'question', count: 'answers' },
  { href: '/bookings', label: 'Bookings', icon: 'bed' },
  { href: '/favorites', label: 'Favorites', icon: 'heart' },
  { href: '/my-map', label: 'My map', icon: 'pin' },
  { href: '/my-photos', label: 'My photos', icon: 'photo' },
]

const CHECK_EVERY_MS = 60_000
const noCounts = { answers: 0, waiting: 0 }

// New answers for the user, and for admins the questions that wait. Checked on every page and once a minute.
function useQuestionCounts(loggedIn, pathname) {
  const [counts, setCounts] = useState(noCounts)
  useEffect(() => {
    if (!loggedIn) return
    let latest = 0
    const check = async () => {
      if (document.hidden) return
      const request = ++latest
      try {
        const response = await fetch('/questions/unread')
        if (response.ok && request === latest) setCounts(await response.json())
      } catch {
        // Offline for a moment. The next check tries again.
      }
    }
    check()
    const timer = setInterval(check, CHECK_EVERY_MS)
    window.addEventListener(READ_EVENT, check)
    document.addEventListener('visibilitychange', check)
    return () => {
      latest = -1
      clearInterval(timer)
      window.removeEventListener(READ_EVENT, check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [loggedIn, pathname])
  return loggedIn ? counts : noCounts
}

function Count({ value, label }) {
  if (!value) return null
  return (
    <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-bloom-600 px-1.5 text-xs font-bold text-surface">
      <span aria-hidden="true">{value > 99 ? '99+' : value}</span><span className="sr-only">{value} {label}</span>
    </span>
  )
}

function Logo({ close }) {
  return (
    <Link href="/" onClick={close} className="mr-auto flex items-center gap-2.5 text-lg font-bold leading-none tracking-tight text-brand-950 lg:mr-4">
      <svg viewBox="0 0 40 40" aria-hidden="true" className="size-9 shrink-0">
        <circle cx="20" cy="20" r="20" fill="#ffb627" />
        <circle cx="20" cy="17" r="8" fill="#c81e5b" />
        <path d="M5 24c8 5 22 5 30 0-2 8-8 12-15 12S7 32 5 24Z" fill="#083a45" />
        <path d="M13 25c1-6 13-6 14 0-4 2-10 2-14 0Z" fill="#fff7e2" />
      </svg>
      <span>Bangladesh <span className="hidden min-[400px]:inline">Tourism</span></span>
    </Link>
  )
}

// A button that opens a list of links. On small screens the list is always open, below its title.
function Group({ title, name = title, links, current, open, onToggle, close, right = false, badge, counts = noCounts, children }) {
  const id = `menu-${name.toLowerCase().replaceAll(' ', '-')}`
  return (
    <div className="lg:relative">
      <p className="mb-1 px-3 text-sm font-semibold text-brand-900/75 lg:hidden">{title}</p>
      <button
        type="button" onClick={onToggle} aria-expanded={open} aria-controls={id}
        className={`hidden min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 font-medium text-brand-900 transition-colors hover:bg-brand-50 aria-expanded:bg-brand-50 lg:flex ${current ? 'bg-brand-50 font-semibold' : ''}`}
      >
        <span className="max-w-32 truncate">{title}</span>
        {badge}
        <Icon name="down" className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div
        id={id}
        className={`grid grid-cols-2 gap-1 lg:absolute lg:top-full lg:mt-2 lg:w-60 lg:grid-cols-1 lg:rounded-2xl lg:border lg:border-brand-100 lg:bg-surface lg:p-2 lg:shadow-lift ${right ? 'lg:right-0' : 'lg:left-0'} ${open ? '' : 'lg:hidden'}`}
      >
        {links.map(({ label, icon, count, ...link }) => (
          <NavLink key={link.href} {...link} onClick={close}><Icon name={icon} className="size-5 text-brand-600" />{label}{count && <Count value={counts[count]} label="new" />}</NavLink>
        ))}
        {children}
      </div>
    </div>
  )
}

// `loading` is shown for a moment, until the server knows who is logged in.
export default function NavBar({ user = null, loading = false }) {
  const pathname = usePathname()
  const counts = useQuestionCounts(Boolean(user), pathname)
  const header = useRef(null)
  const [open, setOpen] = useState(false) // the whole menu, on small screens
  const [group, setGroup] = useState(null) // the open list, on wide screens
  const close = () => {
    setOpen(false)
    setGroup(null)
  }
  const groupProps = (name, links) => ({
    name, links, close, open: group === name, onToggle: () => setGroup(group === name ? null : name),
    current: links.some((link) => isCurrent(pathname, link)),
  })

  useEffect(() => {
    if (!group) return
    const leave = (event) => { if (!header.current.contains(event.target)) setGroup(null) }
    const escape = (event) => {
      if (event.key !== 'Escape') return
      header.current.querySelector('nav button[aria-expanded=true], #account button[aria-expanded=true]')?.focus()
      setGroup(null)
    }
    document.addEventListener('pointerdown', leave)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', leave)
      document.removeEventListener('keydown', escape)
    }
  }, [group])

  return (
    <header ref={header} className="site-header sticky top-0 z-40 border-b border-brand-100 bg-surface text-brand-950 print:hidden">
      <div className="wrap flex min-h-16 flex-wrap items-center gap-x-2 lg:flex-nowrap">
        <Logo close={close} />
        <div className="lg:order-last"><ThemeToggle /></div>
        <button
          type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="site-menu"
          className="btn btn-secondary min-h-10 px-4 py-1.5 lg:hidden"
        >
          <Icon name={open ? 'close' : 'menu'} />{open ? 'Close' : 'Menu'}
          {!open && <Count value={counts.answers + counts.waiting} label="new messages" />}
        </button>
        <div
          id="site-menu"
          className={`${open ? 'flex' : 'hidden'} max-h-[calc(100dvh-4rem)] w-full flex-col gap-5 overflow-y-auto border-t border-brand-100 py-4 lg:contents`}
        >
          <nav aria-label="Main" className="flex flex-col gap-5 lg:mr-auto lg:flex-row lg:gap-1">
            {groups.map(([title, links]) => <Group key={title} title={title} {...groupProps(title, links)} />)}
          </nav>
          <div id="account" className="flex flex-col gap-3 lg:min-h-10 lg:flex-row lg:items-center lg:gap-2">
            {!loading && !user && (
              <div className="flex gap-2">
                <Link href="/login" onClick={close} className="btn btn-secondary min-h-10 py-1.5">Log in</Link>
                <Link href="/register" onClick={close} className="btn btn-primary min-h-10 py-1.5">Register</Link>
              </div>
            )}
            {user?.isAdmin && <Link href="/admin" onClick={close} className="btn btn-secondary min-h-10 py-1.5">Dashboard<Count value={counts.waiting} label="questions to answer" /></Link>}
            {user && (
              <Group
                title={user.name} right counts={counts} badge={<Count value={counts.answers} label="new answers" />}
                {...groupProps('Account', accountLinks)}
              >
                <form action={logout} className="col-span-2 mt-1 border-t border-brand-100 pt-2 lg:col-span-1">
                  <button className="btn btn-soft min-h-10 w-full py-1.5">Log out</button>
                </form>
              </Group>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
