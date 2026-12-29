'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { adminClient } from '@/lib/admin'
import { databaseError, failed, invalid, saved } from '@/lib/form-state'
import { getSiteDetails } from '@/lib/site'

const optional = (max) => z.string().trim().max(max, `Use at most ${max} characters`)
  .transform((value) => value.replace(/\r\n/g, '\n') || null)

const siteSchema = z.object({
  team: optional(120),
  members: optional(1000),
  university: optional(160),
  department: optional(160),
  email: z.union([z.literal('').transform(() => null), z.email('Enter a valid email address').max(254)]),
  phone: z.string().trim().regex(/^(\+?[\d\s-]{3,25})?$/, 'Enter a valid phone number').transform((value) => value || null),
  address: optional(255),
  about_text: optional(5000),
  contact_text: optional(5000),
  privacy_text: optional(5000),
  terms_text: optional(5000),
})

// Shown on the Privacy or Terms page, so a change there gets a new date.
const policyDetails = ['team', 'university', 'email', 'privacy_text', 'terms_text']
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())

export async function saveSiteDetails(previousState, formData) {
  const supabase = await adminClient()
  const text = Object.fromEntries([...formData].map(([name, value]) => [name, typeof value === 'string' ? value.trim() : value]))
  const result = siteSchema.safeParse(text)
  if (!result.success) return invalid(formData, result.error)

  const old = await getSiteDetails()
  const changed = policyDetails.some((name) => (old[name] ?? null) !== result.data[name])
  const { error } = await supabase.from('site_details')
    .update({ ...result.data, ...(changed && { policies_changed_on: today() }) }).eq('id', 1).select('id').single()
  if (error) return failed(formData, { error: databaseError(error) })
  revalidatePath('/', 'layout')
  return saved('Saved. The pages are up to date.')
}
