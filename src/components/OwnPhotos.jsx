import Image from 'next/image'
import Link from 'next/link'
import ActionButton from './ActionButton'
import { deleteVisitorPhoto } from '@/app/my-photos/actions'

export const photoStatus = { pending: 'Waiting for approval', approved: 'Published', rejected: 'Not approved' }

// A user's own photos with their status. Set showPlace on pages about more than one place.
export default function OwnPhotos({ photos, showPlace = false }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {photos.map((photo) => (
        <li key={photo.id} className="card flex gap-3 p-3">
          <div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-brand-50">
            <Image src={photo.url} alt={photo.caption} fill sizes="96px" className="object-cover" />
          </div>
          <div className="min-w-0">
            <p className="line-clamp-2 break-words font-medium">{photo.caption}</p>
            <p className="mb-2 text-sm text-brand-900/75">{photoStatus[photo.status]}{photo.attraction && `, ${photo.attraction.name}`}</p>
            <div className="flex flex-wrap gap-2">
              {showPlace && <Link href={`/destinations/${photo.destination.slug}#visitor-photos`} className="btn btn-soft btn-small">{photo.destination.name}</Link>}
              <ActionButton danger action={deleteVisitorPhoto.bind(null, photo.id)} confirm="Delete this photo?" label={`Delete photo: ${photo.caption}`}>Delete</ActionButton>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
