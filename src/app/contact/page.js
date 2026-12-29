import Link from 'next/link'
import InfoPage, { Detail, EmailLink, ExtraText, InfoList, InfoSection } from '@/components/InfoPage'
import { getSiteDetails } from '@/lib/site'

export const metadata = { title: 'Contact', description: 'How to reach the team behind this website.' }

export default async function ContactPage() {
  const site = await getSiteDetails()
  return (
    <InfoPage title="Contact us" intro="Questions, wrong prices and ideas are all welcome.">
      <div className="panel mt-6 p-4">
        <p className="text-sm text-brand-900/75">Email</p>
        <p className="text-lg"><EmailLink email={site.email} /></p>
        {site.phone && (
          <>
            <p className="mt-3 text-sm text-brand-900/75">Phone</p>
            <p><a href={`tel:${site.phone.replace(/[^\d+]/g, '')}`} className="font-medium underline">{site.phone}</a></p>
          </>
        )}
        {site.address && (
          <>
            <p className="mt-3 text-sm text-brand-900/75">Address</p>
            <p>{site.address}</p>
          </>
        )}
        <p className="mt-3 text-sm text-brand-900/75">Team</p>
        <p><Detail value={site.team} name="team name" />, <Detail value={site.university} name="university" /></p>
      </div>

      <InfoSection title="What to write">
        <InfoList>
          <li><strong>A wrong price, time or place:</strong> the page it is on, and what is correct</li>
          <li><strong>A booking request:</strong> the name of the hotel or transport, and the date. You can see the answer and cancel under <Link href="/bookings" className="underline">Bookings</Link>.</li>
          <li><strong>A photo, review or story that should not be here:</strong> the page it is on, and why</li>
          <li><strong>Your account or your data:</strong> write from the email address of your account</li>
        </InfoList>
      </InfoSection>

      <InfoSection title="In an emergency">
        <p>We cannot help in an emergency. Call <a href="tel:999" className="font-bold underline">999</a>, the National Emergency Service.</p>
        <p><Link href="/travel-tips" className="btn btn-secondary">All emergency contacts</Link></p>
      </InfoSection>
      <ExtraText text={site.contact_text} />
    </InfoPage>
  )
}
