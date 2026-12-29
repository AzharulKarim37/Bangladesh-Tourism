import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { deleteDestination, deletePhoto, makeCover, saveDestination, uploadPhoto } from '../../actions'
import ActionButton from '@/components/ActionButton'
import DataForm from '@/components/DataForm'
import { accommodationFields, attractionFields, destinationFields, placeCostFields, transportFields } from '@/components/admin/fields'
import PhotoForm from '@/components/admin/PhotoForm'
import PhotoSpot from '@/components/admin/PhotoSpot'
import RecordList from '@/components/admin/RecordList'
import AdminsOnly from '@/components/AdminsOnly'
import { withCosts } from '@/lib/destinations'
import { className, takaRange, transportModes } from '@/lib/format'
import { getPlaceCosts } from '@/lib/journey-data'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Edit destination' }

export default async function EditDestinationPage({ params }) {
  const { id } = await params
  if (!/^\d{1,15}$/.test(id)) notFound()
  const user = await requireUser(`/admin/destinations/${id}`)
  if (user.role !== 'admin') return <AdminsOnly />

  const supabase = await createClient()
  const [{ data: place, error }, { data: categories, error: categoryError }] = await Promise.all([
    supabase.from('destinations')
      .select('*, tags (name), images:destination_images (*), attractions (*), accommodations (*), transport_options (*)')
      .eq('id', id)
      .order('id', { referencedTable: 'destination_images' })
      .order('name', { referencedTable: 'attractions' })
      .order('name', { referencedTable: 'accommodations' })
      .order('operator', { referencedTable: 'transport_options' })
      .maybeSingle(),
    supabase.from('categories').select('id, name').order('name'),
  ])
  if (error || categoryError) throw new Error(`Could not load the destination: ${(error || categoryError).message}`)
  if (!place) notFound()

  const spots = place.attractions.map((spot) => [spot.id, spot.name])
  const costs = (await getPlaceCosts())?.filter((cost) => cost.destination_id === place.id)
  const values = { ...withCosts(place), tags: place.tags.map((tag) => tag.name).sort().join(', ') }

  return (
    <div className="max-w-3xl">
      <h1 className="page-title">{place.name}</h1>
      <p className="mb-6">
        {place.is_published
          ? <Link href={`/destinations/${place.slug}`} className="btn btn-soft btn-small">View on the website</Link>
          : <span className="text-sm text-brand-900/75">Hidden from visitors</span>}
      </p>

      <DataForm action={saveDestination.bind(null, place.id)} fields={destinationFields(categories)} values={values} idPrefix="place" />

      <section id="photos" className="mt-10">
        <h2 className="mb-1 text-2xl font-bold">Photos</h2>
        <p className="mb-4 text-brand-900/75">The cover and the next 7 photos are in the slideshow at the top of the page. All of them are under “More photos”.</p>
        {place.images.length > 0 && (
          <ul className="mb-4 grid gap-4 sm:grid-cols-2">
            {place.images.map((image) => (
              <li key={image.id} className="card p-3">
                <div className="relative mb-2 aspect-[3/2] overflow-hidden rounded-xl bg-brand-50">
                  <Image src={image.url} alt={image.alt_text} fill sizes="(min-width: 640px) 360px, 100vw" className="object-cover" />
                </div>
                <p className="text-sm">{image.alt_text}</p>
                {image.credit && <p className="text-sm text-brand-900/75">Credit: {image.credit}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {image.is_cover
                    ? <span className="text-sm font-medium text-brand-800">Cover photo</span>
                    : <ActionButton action={makeCover.bind(null, place.id, image.id)}>Use as cover</ActionButton>}
                  <ActionButton danger action={deletePhoto.bind(null, image.id)} confirm="Delete this photo?">Delete</ActionButton>
                </div>
                {spots.length > 0 && <PhotoSpot image={image} spots={spots} />}
              </li>
            ))}
          </ul>
        )}
        <PhotoForm upload={uploadPhoto.bind(null, place.id)} parts={spots} partName="attraction_id" partLabel="Spot" wholeLabel="The whole destination" />
      </section>

      <RecordList
        table="attractions" title="Attractions" addLabel="Add attraction" parentId={place.id}
        center={place} rows={place.attractions} fields={attractionFields} label={(row) => row.name}
      />
      {costs && (
        <RecordList
          intro={<p className="mb-3">Budgets count these once for the whole trip, not every day. Untick “Count it in every budget” for optional extras such as parasailing.</p>}
          table="place_costs" title="Entry fees and activities" addLabel="Add entry fee or activity" parentId={place.id}
          rows={costs} fields={placeCostFields} newValues={{ in_budget: true }}
          label={(row) => `${row.name}: ${takaRange([row.price_bdt, row.price_max_bdt ?? row.price_bdt])}${row.in_budget ? '' : ' (optional)'}`}
        />
      )}
      <RecordList
        intro={(
          <div className="mb-4 flex flex-wrap gap-3">
            <Link href={`/admin/hotels?place=${place.slug}`} className="btn btn-primary">Find real hotels nearby</Link>
            <Link href="/admin/partners" className="btn btn-secondary">Partner hotels and rooms</Link>
          </div>
        )}
        table="accommodations" title="Places to stay" addLabel="Add place to stay" parentId={place.id}
        center={place} rows={place.accommodations} fields={accommodationFields} newValues={{ is_active: true }}
        label={(row) => row.name + (row.is_partner ? ' (partner)' : '') + (row.is_active ? '' : ' (hidden)')}
      />
      <RecordList
        table="transport_options" title="Transport" addLabel="Add transport" parentId={place.id}
        rows={place.transport_options.map((row) => ({ ...row, departure_time: row.departure_time?.slice(0, 5) }))}
        fields={transportFields} newValues={{ is_active: true, status: 'on_time' }}
        label={(row) => `${transportModes[row.mode]}: ${row.operator}${row.style ? `, ${className(row.mode, row.style)}` : ''}, from ${row.origin}${row.is_active ? '' : ' (hidden)'}`}
      />

      <section className="mt-10 rounded-lg border border-red-300 p-4">
        <h2 className="mb-1 font-semibold">Delete destination</h2>
        <p className="mb-3 text-sm">This also deletes its photos, reviews, hotels and transport. To only hide it, untick “Published” and save.</p>
        <ActionButton danger action={deleteDestination.bind(null, place.id)} confirm={`Delete ${place.name} and everything in it? This cannot be undone.`}>Delete destination</ActionButton>
      </section>
    </div>
  )
}
