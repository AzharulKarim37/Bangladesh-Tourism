import Icon from './Icon'

// Shown where a list has nothing in it yet.
export default function EmptyState({ art = 'hills', children }) {
  return (
    <div className="flex flex-col items-center gap-5 rounded-2xl bg-brand-50 px-6 py-12 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-surface text-brand-800"><Icon name={art} className="size-8" /></span>
      <div className="max-w-lg space-y-4 text-balance text-lg">{children}</div>
    </div>
  )
}
