import Link from 'next/link'
import { savePartner, setPartner } from './actions'
import ActionButton from '@/components/ActionButton'
import { newPartnerFields } from '@/components/admin/fields'
import AdminsOnly from '@/components/AdminsOnly'
import DataForm from '@/components/DataForm'
import { taka } from '@/lib/format'
import { getAllPartners } from '@/lib/partner-stays'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Partner hotels' }

export default async function AdminPartnersPage() {
  const user = await requireUser('/admin/partners')
  if (user.role !== 'admin') return <AdminsOnly />

  const partners = await getAllPartners()
  const heading = <h1 className="page-title">Partner hotels</h1>
  if (!partners) return <>{heading}<p className="mt-4">Run supabase/26_partner_hotels.sql in Supabase first.</p></>

  const supabase = await createClient()
  const [{ data: places, error }, { data: others, error: otherError }] = await Promise.all([
    supabase.from('destinations').select('id, name').order('name'),
    supabase.from('accommodations').select('id, name, destination:destinations (name)').eq('is_partner', false).not('name', 'like', 'Sample %').order('name'),
  ])
  if (error || otherError) throw new Error(`Could not load the hotels: ${(error || otherError).message}`)

  return (
    <div className="max-w-3xl">
      {heading}
      <p className="mb-6 mt-1 text-brand-900/75">Hotels you have an agreement with. Visitors can book their rooms on this website.</p>
      {partners.length === 0 ? <p className="panel p-4">No partner hotels yet. Add the first one below.</p> : (
        <ul className="divide-y divide-brand-100 card">
          {partners.map((stay) => (
            <li key={stay.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="break-words font-semibold">{stay.name}{!stay.is_active && ' (hidden)'}</p>
                <p className="text-sm text-brand-900/75">
                  {stay.destination.name}, {stay.rooms.length === 0 ? 'no rooms yet, so visitors cannot see it' : `${stay.rooms.length} room ${stay.rooms.length === 1 ? 'type' : 'types'} from ${taka(stay.price_per_night_bdt)}`}
                </p>
                {stay.pay_methods?.length === 0 && <p className="text-sm font-medium text-red-800">No payment account, so nobody can book it yet</p>}
              </div>
              <Link href={`/admin/partners/${stay.id}`} aria-label={`Manage ${stay.name}`} className="btn btn-secondary btn-small">Rooms and prices</Link>
            </li>
          ))}
        </ul>
      )}

      {others.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-2xl font-bold">Hotels already on the website</h2>
          <ul className="divide-y divide-brand-100 card">
            {others.map((stay) => (
              <li key={stay.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <p className="min-w-0 break-words">{stay.name}, {stay.destination?.name}</p>
                <ActionButton action={setPartner.bind(null, stay.id, true)} label={`Make ${stay.name} a partner`}>Make partner</ActionButton>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10 card p-5">
        <h2 className="mb-1 text-2xl font-bold">Add a partner hotel</h2>
        <p className="mb-4 text-brand-900/75">Next, you add its rooms, prices and photos.</p>
        <DataForm
          action={savePartner.bind(null, null)} fields={newPartnerFields(places)} idPrefix="partner" submitLabel="Add hotel" center={{ latitude: 23.8, longitude: 90.4 }}
          values={{ is_active: true, check_in_time: '14:00', check_out_time: '11:00' }}
        />
      </section>
    </div>
  )
}
