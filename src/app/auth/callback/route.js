import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

// The link in the confirmation email ends here.
export async function GET(request) {
  const code = request.nextUrl.searchParams.get('code')
  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) redirect('/')
  }
  // The email may still be confirmed, for example if the link was opened in another browser.
  redirect('/login')
}
