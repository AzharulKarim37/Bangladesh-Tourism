import Image from 'next/image'
import Link from 'next/link'
import EmptyState from '@/components/EmptyState'
import PageHeader from '@/components/PageHeader'
import { getDestinations } from '@/lib/destinations'
import { getStories } from '@/lib/stories'
import { getVisitorPhotos } from '@/lib/visitor-photos'

export const metadata = { title: 'Photo gallery' }

export default async function GalleryPage() {
  const [destinations, stories, visitorPhotos] = await Promise.all([getDestinations(), getStories({ status: 'approved' }), getVisitorPhotos({ status: 'approved' })])
  const photos = [
    ...destinations.flatMap((place) => place.images.map((image) => ({
      url: image.url, alt: image.alt_text, label: place.name, href: `/destinations/${place.slug}`,
    }))),
    ...(visitorPhotos ?? []).map((photo) => ({
      url: photo.url, alt: photo.caption, label: `${photo.destination.name}, by ${photo.author_name}`, href: `/destinations/${photo.destination.slug}#visitor-photos`,
    })),
    ...stories.filter((story) => story.photo).map((story) => ({
      ...story.photo, label: `${story.title}, by ${story.author_name}`, href: `/stories/${story.id}`,
    })),
  ]

  return (
    <>
      <PageHeader title="Photo gallery" intro="Places across Bangladesh, photographed by our team and by visitors." />
      {photos.length === 0 ? <EmptyState art="beach"><p>No photos have been added yet.</p></EmptyState> : (
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {photos.map(({ url, alt, label, href }) => (
            <li key={url} className="group relative">
              <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-brand-50 shadow-card">
                <Image src={url} alt={alt} fill sizes="(min-width: 1024px) 360px, 50vw" className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
              </div>
              <Link href={href} className="btn btn-soft btn-small mt-2 after:absolute after:inset-0">{label}</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
