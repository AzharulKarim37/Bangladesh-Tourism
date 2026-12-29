import Image from 'next/image'
import Link from 'next/link'
import { moderatePhoto } from '../moderation'
import { deleteVisitorPhoto } from '@/app/my-photos/actions'
import ActionButton from '@/components/ActionButton'
import { ModerationButtons, StatusTabs, readStatus } from '@/components/admin/Moderation'
import AdminsOnly from '@/components/AdminsOnly'
import { formatDate } from '@/lib/format'
import { requireUser } from '@/lib/user'
import { getVisitorPhotos } from '@/lib/visitor-photos'

export const metadata = { title: 'Visitor photos' }

export default async function AdminPhotosPage({ searchParams }) {
  const user = await requireUser('/admin/photos')
  if (user.role !== 'admin') return <AdminsOnly />

  const status = readStatus(await searchParams)
  const photos = await getVisitorPhotos({ status })

  return (
    <>
      <h1 className="mb-1 page-title">Visitor photos</h1>
      <p className="mb-4">Check that each photo shows the right place and is fine to publish.</p>
      <StatusTabs path="/admin/photos" status={status} />
      {!photos && <p>Run 13_visitor_photos.sql in Supabase first.</p>}
      {photos?.length === 0 && <p>No photos here.</p>}
      {photos?.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo) => (
            <li key={photo.id} className="card overflow-hidden">
              <a href={photo.url} target="_blank" rel="noopener noreferrer" aria-label={`Open in full size: ${photo.caption}`} className="relative block aspect-[4/3] bg-brand-50">
                <Image src={photo.url} alt={photo.caption} fill sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="object-contain" />
              </a>
              <div className="p-4">
                <p className="break-words font-semibold">{photo.caption}</p>
                <p className="mb-2 text-sm text-brand-900/75">{photo.author_name}, {formatDate(photo.created_at)}{photo.attraction && `, ${photo.attraction.name}`}</p>
                <Link href={`/destinations/${photo.destination.slug}#visitor-photos`} className="btn btn-soft btn-small">{photo.destination.name}</Link>
                <ModerationButtons action={moderatePhoto} id={photo.id} status={status} />
                <div className="mt-3"><ActionButton danger action={deleteVisitorPhoto.bind(null, photo.id)} confirm="Delete this photo for good?" label={`Delete photo: ${photo.caption}`}>Delete</ActionButton></div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
