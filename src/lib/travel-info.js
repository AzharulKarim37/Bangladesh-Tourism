import 'server-only'
import { createClient } from './supabase/server'

export async function getTravelInfo() {
  const supabase = await createClient()
  const [tips, contacts] = await Promise.all([
    supabase.from('travel_tips').select('*').order('id'),
    supabase.from('emergency_contacts').select('*').order('id'),
  ])
  const error = tips.error || contacts.error
  if (error) throw new Error(`Could not load travel information: ${error.message}`)
  return { tips: tips.data, contacts: contacts.data }
}
