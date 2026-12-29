import RecordList from '@/components/admin/RecordList'
import AdminsOnly from '@/components/AdminsOnly'
import { getTravelInfo } from '@/lib/travel-info'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Manage travel info' }

const tipFields = [{ name: 'title', label: 'Title', wide: true }, { name: 'body', label: 'Text', type: 'textarea' }]
const contactFields = [
  { name: 'name', label: 'Name' },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'note', label: 'Note (optional)', wide: true },
]

export default async function AdminTravelInfoPage() {
  const user = await requireUser('/admin/travel-info')
  if (user.role !== 'admin') return <AdminsOnly />
  const { tips, contacts } = await getTravelInfo()

  return (
    <div className="max-w-3xl">
      <h1 className="page-title">Travel info</h1>
      <RecordList table="travel_tips" title="Travel tips" addLabel="Add tip" rows={tips} fields={tipFields} label={(row) => row.title} />
      <RecordList table="emergency_contacts" title="Emergency contacts" addLabel="Add contact" rows={contacts} fields={contactFields} label={(row) => `${row.name}: ${row.phone}`} />
    </div>
  )
}
