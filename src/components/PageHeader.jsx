// The top of a page. children: buttons beside the title.
export default function PageHeader({ title, intro, children }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-brand-100 pb-6 print:hidden">
      <div className="max-w-2xl">
        <h1 className="page-title">{title}</h1>
        {intro && <p className="mt-2 text-lg text-brand-900/75">{intro}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  )
}
