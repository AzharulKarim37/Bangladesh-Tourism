import RecordList from '@/components/admin/RecordList'
import AdminsOnly from '@/components/AdminsOnly'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Manage categories' }

export default async function AdminCategoriesPage() {
  const user = await requireUser('/admin/categories')
  if (user.role !== 'admin') return <AdminsOnly />

  const supabase = await createClient()
  const { data: categories, error } = await supabase.from('categories').select('*').order('name')
  if (error) throw new Error(`Could not load categories: ${error.message}`)

  return (
    <div className="max-w-3xl">
      <h1 className="page-title">Categories</h1>
      <p className="mt-1 text-brand-900/75">A category can only be deleted when no destination uses it.</p>
      <RecordList table="categories" title="All categories" addLabel="Add category" rows={categories} fields={[{ name: 'name', label: 'Name', wide: true }]} label={(row) => row.name} />
    </div>
  )
}
