import Image from 'next/image'
import Link from 'next/link'
import { formatDate } from '@/lib/format'

export default function StoryCard({ story }) {
  return (
    <li className="relative overflow-hidden card card-link">
      {story.photo && (
        <div className="relative aspect-[3/2] bg-brand-50">
          <Image src={story.photo.url} alt={story.photo.alt} fill sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="object-cover" />
        </div>
      )}
      <div className="p-5">
        {story.destination && <p className="text-sm font-semibold text-bloom-600">{story.destination.name}</p>}
        <h2 className="break-words text-xl font-bold">
          <Link href={`/stories/${story.id}`} className="after:absolute after:inset-0">{story.title}</Link>
        </h2>
        <p className="text-sm text-brand-900/75">{story.author_name}, {formatDate(story.created_at)}</p>
        <p className="mt-2 line-clamp-3 break-words text-sm">{story.body}</p>
      </div>
    </li>
  )
}
