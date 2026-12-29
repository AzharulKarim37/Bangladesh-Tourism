import Icon from './Icon'
import NavLink from './NavLink'

const tabs = [['/journey', 'route', 'Journey planner'], ['/buses', 'bus', 'Buses'], ['/trains', 'train', 'Trains'], ['/transport', 'car', 'All transport']]

// Joins the pages of the transport section.
export default function TransportTabs() {
  return (
    <nav aria-label="Transport" className="mb-6 flex w-fit max-w-full flex-wrap gap-1 rounded-3xl bg-brand-50 p-1.5">
      {tabs.map(([href, icon, label]) => (
        <NavLink key={href} href={href} variant="tab"><Icon name={icon} className="size-5" />{label}</NavLink>
      ))}
    </nav>
  )
}
