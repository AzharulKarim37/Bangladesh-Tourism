import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { cookieOptions, supabaseConfig } from './config'

// A client that acts as the current visitor. Row level security applies to every query.
export async function createClient() {
  const cookieStore = await cookies()
  const { url, key } = supabaseConfig()

  return createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options)
        } catch {
          // Pages cannot set cookies while rendering. proxy.js refreshes the session instead.
        }
      },
    },
  })
}
