import StoryForm from '@/components/StoryForm'
import { getDestinations } from '@/lib/destinations'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Write a story' }

export default async function NewStoryPage() {
  await requireUser('/stories/new')
  const destinations = await getDestinations()

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 page-title">Write a story</h1>
      <StoryForm places={destinations.map(({ id, name }) => [id, name])} />
    </div>
  )
}
