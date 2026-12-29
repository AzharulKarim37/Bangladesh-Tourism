'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { safePath } from '@/lib/safe-path'
import { createClient } from '@/lib/supabase/server'

const email = z.string('Enter your email').trim().toLowerCase().pipe(z.email('Enter a valid email'))

const loginSchema = z.object({
  email,
  password: z.string('Enter your password').min(1, 'Enter your password'),
})

const registerSchema = z.object({
  name: z.string('Enter your name').trim().min(2, 'Enter your name').max(100, 'Name is too long'),
  email,
  password: z.string('Enter a password').min(8, 'Use at least 8 characters')
    .refine((value) => new TextEncoder().encode(value).length <= 72, 'Password is too long'),
})

const messages = {
  invalid_credentials: 'Wrong email or password',
  email_not_confirmed: 'Please confirm your email first. Check your inbox for the link.',
  user_already_exists: 'An account with this email already exists',
  email_exists: 'An account with this email already exists',
  weak_password: 'Please choose a stronger password',
  over_request_rate_limit: 'Too many attempts. Please try again later.',
  over_email_send_rate_limit: 'Too many emails sent. Please try again later.',
}

function parse(schema, formData) {
  const input = Object.fromEntries(formData)
  // Sent back so the form keeps what was typed. Never includes the password.
  const values = { name: input.name, email: input.email }
  const result = schema.safeParse(input)
  if (result.success) return { data: result.data, values }
  return { failure: { error: 'Please check the form', fields: z.flattenError(result.error).fieldErrors, values } }
}

function authFailure(error, values) {
  if (!messages[error.code]) console.error('Auth error:', error)
  return { error: messages[error.code] ?? 'Something went wrong. Please try again.', values }
}

export async function login(previousState, formData) {
  const { data, values, failure } = parse(loginSchema, formData)
  if (failure) return failure

  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.signInWithPassword(data)
  if (error) return authFailure(error, values)

  const { data: profile, error: profileError } = await supabase
    .from('profiles').select('is_active').eq('id', user.id).maybeSingle()
  if (profileError || !profile?.is_active) {
    await supabase.auth.signOut({ scope: 'local' })
    if (profileError) return authFailure(profileError, values)
    return { error: 'This account has been deactivated', values }
  }
  redirect(safePath(formData.get('next')))
}

export async function register(previousState, formData) {
  const { data, values, failure } = parse(registerSchema, formData)
  if (failure) return failure

  const supabase = await createClient()
  const { data: { session }, error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: { name: data.name },
      emailRedirectTo: `${process.env.SITE_URL || 'http://localhost:3000'}/auth/callback`,
    },
  })
  if (error) return authFailure(error, values)
  // No session means Supabase is waiting for the email address to be confirmed.
  if (!session) return { notice: 'Almost done. Check your email and open the link to confirm your account.' }
  redirect(safePath(formData.get('next')))
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut({ scope: 'local' })
  redirect('/')
}
