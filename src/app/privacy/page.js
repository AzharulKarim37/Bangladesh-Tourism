import InfoPage, { Detail, EmailLink, ExtraText, InfoList, InfoSection } from '@/components/InfoPage'
import { getSiteDetails } from '@/lib/site'

export const metadata = { title: 'Privacy', description: 'What this website stores about you, who can see it and how to have it deleted.' }

const rows = [
  ['Your name and email address', 'Your name appears next to your approved reviews, stories and photos. Only you and our admins can see your email address.'],
  ['Your password', 'Nobody. It is stored in a scrambled form that cannot be read back.'],
  ['Booking requests, with your phone number', 'You and our admins. An admin may pass on what a hotel or operator needs to answer your request.'],
  ['Hotel payments: the amount, method and transaction ID', 'You and our admins. We never ask for a PIN, password or card number.'],
  ['Trip plans and notes', 'You. If you create a private link, anyone who has the link can see the plan and your notes, but not your name.'],
  ['Questions you ask us, and our answers', 'You and our admins.'],
  ['Favorites and visited districts', 'You. Everyone can see how many people saved a place, but not who.'],
  ['Reviews, stories and photos', 'You and our admins at first. Everyone, once an admin approves them.'],
]

export default async function PrivacyPage() {
  const site = await getSiteDetails()
  return (
    <InfoPage title="Privacy" updated={site.policies_changed_on} intro="We store only what the website needs to work. We do not sell your data, show ads or use tracking tools.">
      <InfoSection title="What we store, and who can see it">
        <p>You can explore the website without an account. If you register, we store:</p>
        <dl className="card divide-y divide-brand-100">
          {rows.map(([what, who]) => (
            <div key={what} className="gap-4 p-4 sm:grid sm:grid-cols-[2fr_3fr]">
              <dt className="font-medium">{what}</dt>
              <dd>{who}</dd>
            </div>
          ))}
        </dl>
        <p>The few team members who look after the database can also reach what is stored there. They use this only to keep the website working.</p>
      </InfoSection>

      <InfoSection title="Photos">
        <p>
          Phones often save the place where a photo was taken inside the file. We remove this, and other hidden details,
          before a photo leaves your device.
        </p>
      </InfoSection>

      <InfoSection title="What stays in your browser">
        <InfoList>
          <li>A cookie that keeps you logged in, removed when you log out</li>
          <li>A cookie that remembers the starting town you chose, for up to one year</li>
          <li>Your choice of light or dark mode</li>
        </InfoList>
      </InfoSection>

      <InfoSection title="Other services">
        <InfoList>
          <li><strong>Supabase</strong> stores our accounts, database and photos.</li>
          <li><strong>OpenStreetMap</strong> sends the map pictures directly to your browser, so it can see your IP address and which part of the map you view.</li>
          <li><strong>OSRM and Open-Meteo</strong> receive the locations of towns and places from our server, to find roads and forecasts. They do not receive anything about you.</li>
          <li><strong>WhatsApp</strong> opens only if you choose to send a trip with it.</li>
        </InfoList>
      </InfoSection>

      <InfoSection title="Your choices">
        <InfoList>
          <li>You can delete your trips, questions, reviews, stories, photos and favorites yourself, at any time.</li>
          <li>You can stop sharing a trip. Its link then stops working immediately.</li>
          <li>To see or correct what we store, or to delete your whole account, write to <EmailLink email={site.email} /> from the email address of your account.</li>
        </InfoList>
      </InfoSection>

      <InfoSection title="Who is responsible">
        <p><Detail value={site.team} name="team name" />, <Detail value={site.university} name="university" />. If this page changes, we update the date at the top.</p>
      </InfoSection>
      <ExtraText text={site.privacy_text} />
    </InfoPage>
  )
}
