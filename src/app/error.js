'use client'

import EmptyState from '@/components/EmptyState'

export default function ErrorPage({ retry }) {
  return (
    <div role="alert">
      <EmptyState art="hills">
        <h1 className="page-title">Something went wrong</h1>
        <p>The page could not be loaded.</p>
        <button onClick={() => retry()} className="btn btn-primary">Try again</button>
      </EmptyState>
    </div>
  )
}
