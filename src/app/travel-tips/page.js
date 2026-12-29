import Icon from '@/components/Icon'
import PageHeader from '@/components/PageHeader'
import { getTravelInfo } from '@/lib/travel-info'

export const metadata = { title: 'Travel tips and emergency contacts' }

export default async function TravelTipsPage() {
  const { tips, contacts } = await getTravelInfo()

  return (
    <>
      <PageHeader title="Travel tips" intro="Good to know before you go, and who to call if something goes wrong." />
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_24rem]">
      <section className="lg:order-last">
      <h2 className="mb-3 text-2xl font-bold">Emergency contacts</h2>
      <ul className="divide-y divide-brand-100 card">
        {contacts.map(({ id, name, phone, note }) => (
          <li key={id} className="flex flex-wrap items-baseline justify-between gap-x-4 p-4">
            <div>
              <p className="font-medium">{name}</p>
              {note && <p className="text-sm text-brand-900/75">{note}</p>}
            </div>
            <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="btn btn-soft btn-small"><Icon name="phone" className="size-4" />{phone}</a>
          </li>
        ))}
      </ul>
      </section>
      <div className="space-y-5">
      {tips.map(({ id, title, body }) => (
        <section key={id} className="card p-6">
          <h2 className="mb-1 text-2xl font-bold">{title}</h2>
          <p className="whitespace-pre-line">{body}</p>
        </section>
      ))}
      </div>
      </div>
    </>
  )
}
