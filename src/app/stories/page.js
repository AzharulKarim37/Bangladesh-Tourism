import Link from 'next/link'
import EmptyState from '@/components/EmptyState'
import PageHeader from '@/components/PageHeader'
import StoryCard from '@/components/StoryCard'
import { getStories } from '@/lib/stories'
import { getCurrentUser } from '@/lib/user'

export const metadata = { title: 'Travel stories' }

const statusLabels = { pending: 'Waiting for approval', approved: 'Published', rejected: 'Not approved' }

export default async function StoriesPage() {
  const user = await getCurrentUser()
  const [stories, own] = await Promise.all([
    getStories({ status: 'approved' }),
    user ? getStories({ authorId: user.id }) : [],
  ])

  return (
    <>
      <PageHeader title="Travel stories" intro="Read how other travelers saw Bangladesh, and tell your own story.">
        <Link href="/stories/new" className="btn btn-primary">Write a story</Link>
      </PageHeader>

      {own.length > 0 && (
        <section className="mb-8 panel p-4">
          <h2 className="mb-2 font-semibold">My stories</h2>
          <ul className="space-y-1">
            {own.map(({ id, title, status }) => (
              <li key={id} className="flex flex-wrap justify-between gap-x-4">
                <Link href={`/stories/${id}`} className="btn btn-soft btn-small">{title}</Link>
                <span className="text-sm text-brand-900/75">{statusLabels[status]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {stories.length === 0 ? <EmptyState art="forest"><p>No stories have been published yet. Yours could be the first.</p></EmptyState> : (
        <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((story) => <StoryCard key={story.id} story={story} />)}
        </ul>
      )}
    </>
  )
}
