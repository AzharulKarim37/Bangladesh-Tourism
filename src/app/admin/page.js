import Link from 'next/link'
import AdminsOnly from '@/components/AdminsOnly'
import Icon from '@/components/Icon'
import { AverageRating } from '@/components/Rating'
import { countPaymentsToCheck, countRefunds } from '@/lib/bookings'
import { today } from '@/lib/booking-rules'
import { getDestinations } from '@/lib/destinations'
import { filterDestinations, readFilters } from '@/lib/explore'
import { formatDay } from '@/lib/format'
import { countQuestions } from '@/lib/questions'
import { getSiteDetails, missingDetails } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'
import { getVisitorPhotos } from '@/lib/visitor-photos'

export const metadata = { title: 'Admin dashboard' }

async function countRows(query) {
  const { count, error } = await query
  if (error) throw new Error(`Could not load statistics: ${error.message || 'request failed'}`)
  return count
}

export default async function AdminPage() {
  const user = await requireUser('/admin')
  if (user.role !== 'admin') return <AdminsOnly />

  const supabase = await createClient()
  const rows = (table) => supabase.from(table).select('*', { count: 'exact', head: true })
  const [users, destinationCount, stays, transport, pendingReviews, pendingStories, pendingPhotos, destinations, site, { waiting }, payments, refunds] = await Promise.all([
    countRows(rows('profiles')),
    countRows(rows('destinations')),
    countRows(rows('accommodation_bookings').eq('status', 'pending').is('room_id', null)),
    countRows(rows('transport_bookings').eq('status', 'pending')),
    countRows(rows('reviews').eq('status', 'pending')),
    countRows(rows('posts').eq('status', 'pending')),
    getVisitorPhotos({ status: 'pending' }),
    getDestinations(),
    getSiteDetails(),
    countQuestions(user),
    countPaymentsToCheck(),
    countRefunds(),
  ])
  const missing = missingDetails(site)
  // [name, how many wait, address, icon, colours of the icon]
  const tasks = [
    ['Questions to answer', waiting, '/admin/questions', 'question', 'bg-[#c81e5b] text-white'],
    ['Bookings to confirm', stays + transport, '/admin/bookings', 'calendar', 'bg-[#0f6674] text-white'],
    ['Payments to check', payments, '/admin/bookings?status=confirmed', 'money', 'bg-[#2f7d5b] text-white'],
    ['Refunds to return', refunds, '/admin/bookings?status=cancelled', 'arrow', 'bg-[#7a4d2b] text-white'],
    ['Reviews to approve', pendingReviews, '/admin/reviews', 'star', 'bg-[#ffb627] text-ink'],
    ['Stories to approve', pendingStories, '/admin/stories', 'book', 'bg-[#8d2550] text-white'],
    ['Photos to approve', pendingPhotos?.length ?? 0, '/admin/photos', 'photo', 'bg-[#12525e] text-white'],
  ]
  const toDo = tasks.reduce((sum, [, count]) => sum + count, 0)
  const popular = filterDestinations(destinations, readFilters({ sort: 'popular' }))
    .filter((place) => place.favorite_count > 0).slice(0, 5)

  const most = popular[0]?.favorite_count

  return (
    <div className="space-y-8">
      <header className="overflow-hidden rounded-3xl bg-[#0f6674] bg-linear-to-br from-[#0f6674] to-[#083a45] text-white shadow-lift">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 p-6 sm:p-8">
          <div className="min-w-0">
            <p>{formatDay(today())}</p>
            <h1 className="mt-1 text-3xl font-bold text-white sm:text-4xl">Admin dashboard</h1>
            <p className="mt-2 break-words text-lg">Welcome, {user.name}. {toDo === 0 ? 'Nothing is waiting for you.' : `${toDo} ${toDo === 1 ? 'thing is' : 'things are'} waiting for you.`}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/admin/destinations/new" className="btn btn-primary"><Icon name="pin" />Add destination</Link>
            <Link href="/admin/partners" className="btn border-white/50 text-white hover:bg-white/10 focus-visible:outline-white"><Icon name="bed" />Partner hotels</Link>
          </div>
        </div>
        <dl className="grid grid-cols-2 border-t border-white/20 bg-[#083a45]">
          {[['Registered users', users, 'users', '/admin/users'], ['Destinations', destinationCount, 'pin', '/admin/destinations']].map(([label, value, icon, href], index) => (
            <div key={label} className={`relative flex flex-wrap items-center gap-x-3 gap-y-1 px-6 py-4 hover:bg-white/10 sm:px-8 ${index ? 'border-l border-white/20' : ''}`}>
              <dt className="order-last"><Link href={href} className="after:absolute after:inset-0 focus-visible:outline-white">{label}</Link></dt>
              <dd className="flex items-center gap-3 text-2xl font-bold"><Icon name={icon} className="size-6 text-[#ffd066]" />{value}</dd>
            </div>
          ))}
        </dl>
      </header>

      {waiting > 0 && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun-100 p-4">
          <p className="font-medium">{waiting === 1 ? 'A user is' : `${waiting} users’ questions are`} waiting for an answer.</p>
          <Link href="/admin/questions" className="btn btn-primary btn-small">Answer now</Link>
        </div>
      )}
      {missing.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-100 p-4 text-amber-900">
          <p>The About, Contact, Privacy and Terms pages still need: {missing.join(', ')}.</p>
          <Link href="/admin/site" className="btn btn-secondary btn-small">Fill in</Link>
        </div>
      )}

      <section>
        <h2 className="mb-4 text-2xl font-bold">Your tasks</h2>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {/* Three cards in the first row and four in the second. */}
          {tasks.map(([label, value, href, icon, colors], index) => (
            <div key={label} className={`card card-link relative flex items-center gap-3.5 ${index < 3 ? 'p-5 lg:col-span-4' : 'p-4 lg:col-span-3'} ${value > 0 ? 'border-2 border-sun-500' : ''}`}>
              <span aria-hidden="true" className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${colors}`}><Icon name={icon} className={`size-6 ${icon === 'arrow' ? 'rotate-180' : ''}`} /></span>
              <div className="flex min-w-0 flex-col-reverse">
                <dt className="font-medium"><Link href={href} className="after:absolute after:inset-0 after:rounded-2xl">{label}</Link></dt>
                <dd className={`text-3xl font-bold leading-tight ${value === 0 ? 'text-brand-900/75' : ''}`}>{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-bold">Most saved destinations</h2>
        {popular.length === 0 ? <p className="card p-5">Nobody has saved a destination yet.</p> : (
          <ol className="card space-y-5 p-5 sm:p-6">
            {popular.map((place) => (
              <li key={place.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <Link href={`/destinations/${place.slug}`} className="min-w-0 break-words font-semibold hover:underline">{place.name}</Link>
                  <span className="text-sm">
                    Saved {place.favorite_count} {place.favorite_count === 1 ? 'time' : 'times'},{' '}
                    <AverageRating average={place.rating_average} count={place.review_count} />
                  </span>
                </div>
                <div aria-hidden="true" className="mt-2 h-2.5 overflow-hidden rounded-full bg-brand-100"><div className="h-full rounded-full bg-brand-600" style={{ width: `${(place.favorite_count / most) * 100}%` }} /></div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}
