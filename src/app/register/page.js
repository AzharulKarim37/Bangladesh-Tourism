import Link from 'next/link'
import { redirect } from 'next/navigation'
import { register } from '../auth/actions'
import AuthForm from '@/components/AuthForm'
import AuthShell from '@/components/AuthShell'
import { safePath } from '@/lib/safe-path'
import { getCurrentUser } from '@/lib/user'

export const metadata = { title: 'Create an account' }

const fields = [
  { name: 'name', label: 'Full name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', hint: 'At least 8 characters' },
]

export default async function RegisterPage({ searchParams }) {
  const next = safePath((await searchParams).next)
  if (await getCurrentUser()) redirect(next)

  return (
    <AuthShell title="Create an account">
      <AuthForm action={register} fields={fields} next={next} submitLabel="Create account" />
      <p className="mt-4 text-sm">
        Already registered?{' '}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn btn-soft btn-small">Log in</Link>
      </p>
    </AuthShell>
  )
}
