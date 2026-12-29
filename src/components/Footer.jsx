import Link from 'next/link'

const groups = [
  ['Explore', [['/', 'Destinations'], ['/hotels', 'Partner hotels'], ['/recommendations', 'For you'], ['/gallery', 'Gallery'], ['/stories', 'Stories']]],
  ['Getting around', [['/journey', 'Journey planner'], ['/buses', 'Buses'], ['/trains', 'Trains'], ['/transport', 'All transport'], ['/budget', 'Budget']]],
  ['Help', [['/travel-tips', 'Travel tips and emergency contacts'], ['/about', 'About'], ['/contact', 'Contact'], ['/privacy', 'Privacy'], ['/terms', 'Terms']]],
]

export default function Footer() {
  return (
    <footer className="mt-16 bg-brand-950 text-white print:hidden">
      <div className="wrap grid gap-x-8 gap-y-10 py-12 sm:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1.4fr]">
        <div className="sm:col-span-3 lg:col-span-1">
          <p className="text-xl font-bold tracking-tight">Bangladesh Tourism</p>
          <p className="mt-2 max-w-xs text-brand-100">Prices and distances are estimates. Check them before you travel.</p>
        </div>
        {groups.map(([title, links]) => (
          <nav key={title} aria-label={`Footer: ${title}`}>
            <p className="mb-2 font-semibold text-white">{title}</p>
            <ul>
              {links.map(([href, label]) => (
                <li key={href}><Link href={href} className="-mx-2 inline-block rounded-lg px-2 py-1.5 text-brand-100 transition-colors hover:bg-brand-700 hover:text-white">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  )
}
