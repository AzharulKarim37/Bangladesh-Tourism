import Link from 'next/link'
import { redirect } from 'next/navigation'
import { login } from '../auth/actions'
import AuthForm from '@/components/AuthForm'
import AuthShell from '@/components/AuthShell'
import { safePath } from '@/lib/safe-path'
import { getCurrentUser } from '@/lib/user'

export const metadata = { title: 'Log in' }

const fields = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
]

export default async function LoginPage({ searchParams }) {
  const next = safePath((await searchParams).next)
  if (await getCurrentUser()) redirect(next)

  return (
    <AuthShell title="Log in">
      <AuthForm action={login} fields={fields} next={next} submitLabel="Log in" />
      <p className="mt-4 text-sm">
        New here?{' '}
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="btn btn-soft btn-small">Create an account</Link>
      </p>
    </AuthShell>
  )
}
