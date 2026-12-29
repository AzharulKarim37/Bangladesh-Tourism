import { updateUser } from '../actions'
import ActionButton from '@/components/ActionButton'
import AdminsOnly from '@/components/AdminsOnly'
import { formatDate } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Manage users' }

export default async function AdminUsersPage() {
  const user = await requireUser('/admin/users')
  if (user.role !== 'admin') return <AdminsOnly />

  const supabase = await createClient()
  const { data: users, error } = await supabase.rpc('admin_list_users')
  if (error) throw new Error(`Could not load users: ${error.message}`)

  return (
    <>
      <h1 className="mb-6 page-title">Users</h1>
      <ul className="divide-y divide-brand-100 card">
        {users.map(({ id, name, email, role, is_active: active, created_at: joined }) => (
          <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4">
            <div className="min-w-0">
              <p className="font-medium">
                {name}
                {role === 'admin' && <span className="ml-2 rounded-lg bg-brand-100 px-2 py-0.5 text-sm text-brand-900">Admin</span>}
                {!active && <span className="ml-2 rounded-lg bg-red-100 px-2 py-0.5 text-sm text-red-900">Deactivated</span>}
              </p>
              <p className="break-all text-sm text-brand-900/75">{email}, joined {formatDate(joined)}</p>
            </div>
            {id === user.id ? <span className="text-sm text-brand-900/75">This is you</span> : (
              <div className="flex flex-wrap gap-3">
                <ActionButton
                  action={updateUser.bind(null, id, role === 'admin' ? 'user' : 'admin', active)}
                  confirm={role === 'admin' ? `Remove admin access from ${name}?` : `Make ${name} an admin? They will be able to change everything on the site.`}
                >
                  {role === 'admin' ? 'Remove admin' : 'Make admin'}
                </ActionButton>
                <ActionButton
                  danger={active}
                  action={updateUser.bind(null, id, role, !active)}
                  confirm={active ? `Deactivate ${name}? They will be logged out.` : undefined}
                >
                  {active ? 'Deactivate' : 'Activate'}
                </ActionButton>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
