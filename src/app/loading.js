export default function Loading() {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
        <div className="h-10 w-64 max-w-full rounded-xl bg-brand-100" />
        <div className="mt-3 h-5 w-96 max-w-full rounded-lg bg-brand-50" />
        <div className="mt-8 h-32 rounded-2xl bg-brand-50" />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => <div key={item} className="h-72 rounded-2xl bg-brand-50" />)}
        </div>
      </div>
    </div>
  )
}
