import Link from 'next/link'
import AdminsOnly from '@/components/AdminsOnly'
import { divisions } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Manage destinations' }

export default async function AdminDestinationsPage() {
  const user = await requireUser('/admin/destinations')
  if (user.role !== 'admin') return <AdminsOnly />

  const supabase = await createClient()
  const { data: places, error } = await supabase
    .from('destinations')
    .select('id, name, slug, district, division, is_published, category:categories (name), images:destination_images (count)')
    .order('name')
  if (error) throw new Error(`Could not load destinations: ${error.message}`)

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="page-title">Destinations</h1>
        <Link href="/admin/destinations/new" className="btn btn-primary">Add destination</Link>
      </div>
      <ul className="divide-y divide-brand-100 card">
        {places.map((place) => {
          const photos = place.images[0].count
          return (
            <li key={place.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
              <div>
                <p className="text-lg font-semibold">{place.name}</p>
                <p className="text-sm text-brand-900/75">
                  {place.district}, {divisions[place.division]}. {place.category.name}. {photos === 0 ? 'No photos' : photos === 1 ? '1 photo' : `${photos} photos`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {place.is_published
                  ? <Link href={`/destinations/${place.slug}`} aria-label={`View ${place.name}`} className="btn btn-soft btn-small">View</Link>
                  : <span className="rounded-lg bg-amber-100 px-2 py-1 text-sm text-amber-900">Hidden</span>}
                <Link href={`/admin/destinations/${place.id}`} aria-label={`Edit ${place.name}`} className="btn btn-primary btn-small">Edit</Link>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
