import { priceRuleFields } from '@/components/admin/fields'
import RecordList from '@/components/admin/RecordList'
import AdminsOnly from '@/components/AdminsOnly'
import { getPriceRules } from '@/lib/journey-data'
import { percentText, ruleDays } from '@/lib/seasons'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Season prices' }

export default async function AdminSeasonsPage() {
  const user = await requireUser('/admin/seasons')
  if (user.role !== 'admin') return <AdminsOnly />

  const supabase = await createClient()
  const [rules, { data: places, error }] = await Promise.all([
    getPriceRules({ all: true }), supabase.from('destinations').select('id, name').order('name'),
  ])
  if (error) throw new Error(`Could not load the destinations: ${error.message}`)
  const heading = <h1 className="page-title">Season and weekend prices</h1>
  if (!rules) return <>{heading}<p className="mt-4">Run 19_season_prices.sql in Supabase first.</p></>

  const placeName = (id) => (id === null ? 'All destinations' : places.find((place) => place.id === id)?.name)
  return (
    <div className="max-w-3xl">
      {heading}
      <p className="mt-2">Enter hotel and room prices for an ordinary night. These rules then raise or lower them in every budget that has a date.</p>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li>A weekend is added to a season: +30% and +15% make +45%.</li>
        <li>If two periods overlap, only the shorter one counts, such as Eid during the winter.</li>
        <li>A destination’s own weekend rule replaces the general one.</li>
      </ul>
      <RecordList
        table="price_rules" title="Rules" addLabel="Add season, holiday or weekend" rows={rules}
        fields={priceRuleFields(places)} newValues={{ is_active: true, kind: 'dates' }}
        label={(row) => `${row.name}, ${placeName(row.destination_id)}: ${percentText(row.percent)}, ${ruleDays(row)}${row.every_year ? ' every year' : ''}${row.is_active ? '' : ' (not used)'}`}
      />
    </div>
  )
}
