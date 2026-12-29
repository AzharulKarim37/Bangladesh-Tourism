// Shared by the server client and the proxy. Read on each call, so builds work without it.
export function supabaseConfig() {
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = process.env
  if (!url || !key) {
    throw new Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in web/.env.local, then restart. See README.md.')
  }
  return { url, key }
}

// Only the server talks to Supabase, so page scripts never need to read the session.
export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production' && !process.env.SITE_URL?.startsWith('http://'),
}
