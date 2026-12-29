import Link from 'next/link'
import { saveSiteDetails } from './actions'
import AdminsOnly from '@/components/AdminsOnly'
import DataForm from '@/components/DataForm'
import { getSiteDetails, missingDetails } from '@/lib/site'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Site details' }

const extraText = (name, page) => ({
  name, label: `Extra text for the ${page} page (optional)`, type: 'textarea', hint: 'Shown at the end of the page',
})

const fields = [
  { name: 'team', label: 'Team name' },
  { name: 'email', label: 'Public email address', type: 'email', hint: 'Everyone can see it' },
  { name: 'university', label: 'University' },
  { name: 'department', label: 'Department' },
  { name: 'members', label: 'Team members', type: 'textarea', hint: 'One name on each line' },
  { name: 'phone', label: 'Public phone number (optional)', type: 'tel', hint: 'Everyone can see it' },
  { name: 'address', label: 'Address (optional)' },
  extraText('about_text', 'About'),
  extraText('contact_text', 'Contact'),
  extraText('privacy_text', 'Privacy'),
  extraText('terms_text', 'Terms'),
]
const pages = [['/about', 'About'], ['/contact', 'Contact'], ['/privacy', 'Privacy'], ['/terms', 'Terms']]

export default async function AdminSitePage() {
  const user = await requireUser('/admin/site')
  if (user.role !== 'admin') return <AdminsOnly />
  const site = await getSiteDetails()
  const missing = missingDetails(site)

  return (
    <div className="max-w-3xl">
      <h1 className="page-title">Site details</h1>
      <p className="mt-1 text-brand-900/75">Shown on the About, Contact, Privacy and Terms pages.</p>
      <p className="mb-6 mt-3 flex flex-wrap gap-2">
        {pages.map(([href, label]) => <Link key={href} href={href} className="btn btn-soft btn-small">See {label}</Link>)}
      </p>
      {!site.ready
        ? <p className="rounded-xl bg-amber-100 p-3 text-amber-900">Run supabase/16_site_details.sql in the Supabase SQL Editor first.</p>
        : (
          <>
            {missing.length > 0 && <p className="mb-6 rounded-xl bg-amber-100 p-3 text-amber-900">Still to fill in: {missing.join(', ')}.</p>}
            <DataForm action={saveSiteDetails} fields={fields} values={site} idPrefix="site" />
          </>
        )}
    </div>
  )
}
