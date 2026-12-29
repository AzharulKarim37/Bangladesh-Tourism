import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

// Up to five published stories about a place. Shows nothing when there are none.
export default async function StoryLinks({ destinationId }) {
  const supabase = await createClient()
  const { data: stories, error } = await supabase
    .from('posts').select('id, title').eq('destination_id', destinationId).eq('status', 'approved')
    .order('created_at', { ascending: false }).limit(5)
  if (error) throw new Error(`Could not load stories: ${error.message}`)
  if (!stories.length) return null

  return (
    <section className="mt-12 scroll-mt-14">
      <h2 className="mb-3 text-2xl font-bold">Travel stories</h2>
      <ul className="space-y-1">
        {stories.map(({ id, title }) => (
          <li key={id}><Link href={`/stories/${id}`} className="btn btn-soft btn-small">{title}</Link></li>
        ))}
      </ul>
    </section>
  )
}
