import Link from 'next/link'
import OwnPhotos from './OwnPhotos'
import PhotoUpload from './PhotoUpload'
import PhotoViewer from './PhotoViewer'
import { districtSlug, districts } from '@/lib/districts'
import { formatDate } from '@/lib/format'
import { getVisitedDistricts } from '@/lib/visited'
import { getVisitorPhotos } from '@/lib/visitor-photos'

// approved: from getVisitorPhotos().
// Approved photos of a place, the visitor's own photos that are not published, and the form to add more.
export default async function VisitorPhotos({ place, user, approved }) {
  const [own, visited] = await Promise.all([
    user ? getVisitorPhotos({ destinationId: place.id, userId: user.id }) : [],
    user ? getVisitedDistricts() : null,
  ])
  if (!approved || !own) return null

  const slug = districtSlug(place.district)
  const district = visited && !visited.includes(slug) ? districts.find((item) => item.slug === slug) : null
  return (
    <section id="visitor-photos" className="mt-12 scroll-mt-14 border-t border-brand-100 pt-10">
      <h2 className="mb-1 text-2xl font-bold">Photos by visitors{approved.length > 0 && ` (${approved.length})`}</h2>
      {approved.length > 0 && <p className="mb-4 text-brand-900/75">{place.name}, as other travelers saw it.</p>}
      {approved.length === 0
        ? <p className="mb-4">No visitor photos yet. Have you been to {place.name}? Be the first to share one.</p>
        : (
          <PhotoViewer photos={approved.map((photo) => ({
            id: photo.id, url: photo.url, caption: photo.caption, author: photo.author_name, date: formatDate(photo.created_at), spot: photo.attraction?.name ?? null,
          }))} />
        )}
      {own.length > 0 && (
        <details className="my-4" open={own.some(({ status }) => status !== 'approved')}>
          <summary className="mb-3 cursor-pointer font-semibold">Your photos of this place ({own.length})</summary>
          <OwnPhotos photos={own} />
        </details>
      )}
      <div className="mt-4">
        {user
          ? (
            <PhotoUpload
              destinationId={place.id} placeName={place.name} spots={place.attractions.map(({ id, name }) => [id, name])}
              district={district ? { slug: district.slug, name: district.name } : null}
            />
          )
          : (
            <p>
              <Link href={`/login?next=${encodeURIComponent(`/destinations/${place.slug}`)}`} className="btn btn-soft btn-small">Log in</Link>
              {' '}to share your photos.
            </p>
          )}
      </div>
    </section>
  )
}
