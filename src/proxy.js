import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import { cookieOptions, supabaseConfig } from './lib/supabase/config'

// Renews an expired login before the page renders. Access checks are in lib/user.js.
export async function proxy(request) {
  let response = NextResponse.next({ request })
  const { url, key } = supabaseConfig()

  const supabase = createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options)
        for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value)
      },
    },
  })
  await supabase.auth.getClaims()

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:ico|svg|png|jpg|jpeg|webp)$).*)'],
}
