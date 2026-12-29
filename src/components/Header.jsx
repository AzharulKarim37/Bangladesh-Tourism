import { Suspense } from 'react'
import NavBar from './NavBar'
import { getCurrentUser } from '@/lib/user'

async function UserNavBar() {
  const user = await getCurrentUser()
  return <NavBar user={user && { name: user.name, isAdmin: user.role === 'admin' }} />
}

export default function Header() {
  return <Suspense fallback={<NavBar loading />}><UserNavBar /></Suspense>
}
