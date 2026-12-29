import Link from 'next/link'
import InfoPage, { EmailLink, ExtraText, InfoList, InfoSection } from '@/components/InfoPage'
import { getSiteDetails } from '@/lib/site'

export const metadata = { title: 'Terms', description: 'The rules for using this website.' }

export default async function TermsPage() {
  const site = await getSiteDetails()
  return (
    <InfoPage title="Terms of use" updated={site.policies_changed_on} intro="By using this website, you agree to these rules. We kept them short.">
      <InfoSection title="Check before you travel">
        <InfoList>
          <li>This is a student project. Prices, fares, times, distances and budgets are estimates and can be wrong or out of date.</li>
          <li>Train times and transport status are updated by hand. They are not live.</li>
          <li>Confirm important details with the hotel, the operator or the railway, and follow local safety advice.</li>
          <li>Listings marked “Sample” are examples. They are not real businesses.</li>
        </InfoList>
      </InfoSection>

      <InfoSection title="Bookings">
        <InfoList>
          <li>“Book on hotel website” opens the hotel’s own website. That booking is between you and the hotel, and we cannot see, change or cancel it.</li>
          <li>Rooms in our partner hotels can be booked here. A booking counts only when it shows “Confirmed”.</li>
          <li>The price of a room is fixed when you book it. A transport booking is a request until an admin confirms it.</li>
          <li>A room in a partner hotel is only booked when the hotel has received the first half of the price. Without a payment, we hold it for a short time, and then it is free for others again. You pay the second half at check-out. The money goes directly to the hotel, and we only record it.</li>
          <li>If you cancel after paying, the cancellation rule on the hotel’s page decides how much you get back. If a hotel has no rule, the hotel decides.</li>
          <li>You pay transport operators directly, and their own rules apply.</li>
          <li>You can cancel under <Link href="/bookings" className="underline">Bookings</Link> until the day of check-in or travel.</li>
          <li>Please send only requests that you mean, with a phone number that works.</li>
        </InfoList>
      </InfoSection>

      <InfoSection title="Reviews, stories and photos">
        <InfoList>
          <li>Share only your own words and photos, or ones you have permission to use.</li>
          <li>Ask people before you share a photo that shows them clearly.</li>
          <li>Be honest and polite. Do not post insults, threats, ads or private details of others.</li>
          <li>What you share stays yours. You allow us to show it on this website until you delete it.</li>
          <li>An admin checks everything first, and may reject or remove it.</li>
        </InfoList>
      </InfoSection>

      <InfoSection title="Your account">
        <InfoList>
          <li>Keep your password to yourself, and use your own email address.</li>
          <li>We may deactivate accounts that break these rules or try to harm the website.</li>
        </InfoList>
      </InfoSection>

      <InfoSection title="Questions">
        <p>Write to <EmailLink email={site.email} />. Our <Link href="/privacy" className="underline">Privacy page</Link> explains what we store.</p>
      </InfoSection>
      <ExtraText text={site.terms_text} />
    </InfoPage>
  )
}
