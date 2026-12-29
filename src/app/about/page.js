import Link from 'next/link'
import InfoPage, { Detail, ExtraText, InfoList, InfoSection } from '@/components/InfoPage'
import { photoCredits } from '@/lib/covers'
import { getSiteDetails, memberNames } from '@/lib/site'

export const metadata = { title: 'About', description: 'What this website does, who built it and where its information comes from.' }

const Source = ({ href, children }) => <a href={href} className="underline">{children}</a>

export default async function AboutPage() {
  const site = await getSiteDetails()
  const members = memberNames(site)
  return (
    <InfoPage title="About this website" intro="Bangladesh Tourism helps you choose a place to visit in Bangladesh, find out how to get there and plan the trip.">
      <InfoSection title="What you can do here">
        <InfoList>
          <li>Find destinations by place, interest, or what you can spend</li>
          <li>Compare routes by train, bus and car, with fares where we know them</li>
          <li>Plan a trip day by day, with a map, a budget and a shorter route</li>
          <li>Send booking requests for places to stay and transport</li>
          <li>Share reviews, stories and photos of places you have visited</li>
        </InfoList>
        <p><Link href="/" className="btn btn-primary">Explore destinations</Link></p>
      </InfoSection>

      <InfoSection title="Who built it">
        <p>
          This is a student project by <Detail value={site.team} name="team name" />, <Detail value={site.department} name="department" />,{' '}
          <Detail value={site.university} name="university" />. It is not an official government or railway website.
        </p>
        {members.length > 0
          ? <InfoList>{members.map((member) => <li key={member}>{member}</li>)}</InfoList>
          : <p><Detail name="names of the team members" /></p>}
      </InfoSection>

      <InfoSection title="Where the information comes from">
        <InfoList>
          <li>Destinations, prices and tips: collected by our team. Listings marked “Sample” are examples, not real businesses.</li>
          <li>Maps, railway lines and many hotel locations: <Source href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</Source></li>
          <li>Road routes: <Source href="https://project-osrm.org/">OSRM</Source></li>
          <li>Train times: Bangladesh Railway Timetable 54, through the AmaderTrain project, and e-ticket train details from December 2026</li>
          <li>Weather: <Source href="https://open-meteo.com/">Open-Meteo</Source></li>
          <li>District borders: Bangladesh Bureau of Statistics and OCHA, through <Source href="https://www.geoboundaries.org">geoBoundaries</Source> (CC BY 3.0 IGO)</li>
          <li>Town locations: OpenStreetMap and the <Source href="https://github.com/nuhil/bangladesh-geocode">bangladesh-geocode</Source> project</li>
        </InfoList>
        <p>Found something wrong? <Link href="/contact" className="font-medium underline">Tell us</Link>, and we will check it.</p>
      </InfoSection>
      <InfoSection title="Photo credits">
        <p>Where we have few photos of our own, we show these free photos from Wikimedia Commons, made smaller. Thank you to the photographers.</p>
        <InfoList>
          {photoCredits.map(({ file, alt, author, license, licenseUrl, page }) => (
            <li key={file}>
              <a href={page} target="_blank" rel="noopener noreferrer" className="underline">{alt}</a>, by {author},{' '}
              {licenseUrl ? <a href={licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">{license}</a> : license}
            </li>
          ))}
        </InfoList>
      </InfoSection>

      <ExtraText text={site.about_text} />
    </InfoPage>
  )
}
