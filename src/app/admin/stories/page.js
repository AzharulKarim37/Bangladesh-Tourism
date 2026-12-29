import Image from 'next/image'
import Link from 'next/link'
import { moderateStory } from '../moderation'
import { ModerationButtons, StatusTabs, readStatus } from '@/components/admin/Moderation'
import AdminsOnly from '@/components/AdminsOnly'
import { formatDate } from '@/lib/format'
import { getStories } from '@/lib/stories'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Manage stories' }

export default async function AdminStoriesPage({ searchParams }) {
  const user = await requireUser('/admin/stories')
  if (user.role !== 'admin') return <AdminsOnly />

  const status = readStatus(await searchParams)
  const stories = await getStories({ status })

  return (
    <>
      <h1 className="mb-4 page-title">Stories</h1>
      <StatusTabs path="/admin/stories" status={status} />
      {stories.length === 0 ? <p>No stories here.</p> : (
        <ul className="space-y-4">
          {stories.map((story) => (
            <li key={story.id} className="card p-4">
              <Link href={`/stories/${story.id}`} className="btn btn-soft btn-small">{story.title}</Link>
              <p className="text-sm text-brand-900/75">
                {story.author_name}, {formatDate(story.created_at)}{story.destination && `, ${story.destination.name}`}
              </p>
              {story.photo && (
                <div className="relative my-3 aspect-[3/2] max-w-xs overflow-hidden rounded-xl bg-brand-50">
                  <Image src={story.photo.url} alt={story.photo.alt} fill sizes="320px" className="object-cover" />
                </div>
              )}
              <p className="mt-1 line-clamp-6 whitespace-pre-line break-words">{story.body}</p>
              <ModerationButtons action={moderateStory} id={story.id} status={status} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
