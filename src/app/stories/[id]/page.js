import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { deleteStory } from '../actions'
import ActionButton from '@/components/ActionButton'
import { formatDate } from '@/lib/format'
import { getStory } from '@/lib/stories'
import { getCurrentUser } from '@/lib/user'

const notices = {
  pending: 'This story is waiting for approval. Visitors cannot see it yet.',
  rejected: 'This story was not approved, so visitors cannot see it.',
}

export async function generateMetadata({ params }) {
  const story = await getStory((await params).id)
  return { title: story?.title ?? 'Story not found' }
}

export default async function StoryPage({ params }) {
  const [story, user] = await Promise.all([getStory((await params).id), getCurrentUser()])
  if (!story) notFound()
  const canDelete = user && (user.id === story.author_id || user.role === 'admin')

  return (
    <article className="max-w-3xl">
      <Link href="/stories" className="btn btn-soft btn-small"><span aria-hidden="true">←</span> All stories</Link>
      {notices[story.status] && <p className="mt-3 rounded-xl bg-amber-100 p-3 text-amber-900">{notices[story.status]}</p>}
      <h1 className="mt-3 break-words page-title">{story.title}</h1>
      <p className="mb-6 text-brand-900/75">
        {story.author_name}, {formatDate(story.created_at)}
        {story.destination && (
          <>{' · '}<Link href={`/destinations/${story.destination.slug}`} className="btn btn-soft btn-small">{story.destination.name}</Link></>
        )}
      </p>
      {story.photo && (
        <div className="relative mb-6 aspect-[3/2] overflow-hidden rounded-xl bg-brand-50">
          <Image src={story.photo.url} alt={story.photo.alt} fill preload sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
        </div>
      )}
      <p className="whitespace-pre-line break-words">{story.body}</p>
      {canDelete && (
        <p className="mt-8"><ActionButton danger action={deleteStory.bind(null, story.id)} confirm="Delete this story?">Delete story</ActionButton></p>
      )}
    </article>
  )
}
