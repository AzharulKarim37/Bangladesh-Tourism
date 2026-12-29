import AdminMenu from '@/components/admin/AdminMenu'
import { getCurrentUser } from '@/lib/user'

// Only adds the menu and the colours of the admin pages. Every admin page checks access itself.
export default async function AdminLayout({ children }) {
  const user = await getCurrentUser()
  if (user?.role !== 'admin') return children
  return (
    <div className="admin-area grid gap-6 xl:grid-cols-[13.5rem_minmax(0,1fr)] xl:gap-8">
      <AdminMenu />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
