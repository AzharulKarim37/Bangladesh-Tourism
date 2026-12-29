import { saveDestination } from '../../actions'
import DataForm from '@/components/DataForm'
import { destinationFields } from '@/components/admin/fields'
import AdminsOnly from '@/components/AdminsOnly'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Add destination' }

export default async function NewDestinationPage() {
  const user = await requireUser('/admin/destinations/new')
  if (user.role !== 'admin') return <AdminsOnly />

  const supabase = await createClient()
  const { data: categories, error } = await supabase.from('categories').select('id, name').order('name')
  if (error) throw new Error(`Could not load categories: ${error.message}`)

  return (
    <div className="max-w-3xl">
      <h1 className="mb-2 page-title">Add destination</h1>
      <p className="mb-6 text-brand-900/75">You can add photos, attractions, hotels and transport after saving.</p>
      <DataForm action={saveDestination.bind(null, null)} fields={destinationFields(categories)} values={{ is_published: true }} idPrefix="place" submitLabel="Add destination" />
    </div>
  )
}
