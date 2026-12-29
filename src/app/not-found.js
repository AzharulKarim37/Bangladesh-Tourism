import Link from 'next/link'
import EmptyState from '@/components/EmptyState'

export const metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <EmptyState art="water">
      <h1 className="page-title">Page not found</h1>
      <p>The address may be wrong, or the page may have been removed.</p>
      <Link href="/" className="btn btn-primary">See all destinations</Link>
    </EmptyState>
  )
}
