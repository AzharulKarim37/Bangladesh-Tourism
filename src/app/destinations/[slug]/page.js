import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import AskButton from '@/components/AskButton'
import AskUs, { AskBanner } from '@/components/AskUs'
import CoverArt from '@/components/CoverArt'
import DestinationCard from '@/components/DestinationCard'
import FavoriteButton from '@/components/FavoriteButton'
import FoodList from '@/components/FoodList'
import Icon from '@/components/Icon'
import NearestStays from '@/components/NearestStays'
import PhotoHero from '@/components/PhotoHero'
import PhotoMosaic from '@/components/PhotoMosaic'
import PlaceStory from '@/components/PlaceStory'
import WhyVisit from '@/components/WhyVisit'
import Reviews from '@/components/Reviews'
import SectionNav from '@/components/SectionNav'
import { SpotList, SpotMap, SpotProvider } from '@/components/Spots'
import StartRoute from '@/components/StartRoute'
import StoryLinks from '@/components/StoryLinks'
import VisitorPhotos from '@/components/VisitorPhotos'
import Weather from '@/components/Weather'
import { getDestination, getDestinations } from '@/lib/destinations'
import { nearestTo } from '@/lib/explore'
import { getFavoriteIds } from '@/lib/favorites'
import { divisions, formatDay, taka, takaRange, transportDetails, transportModes, transportStatuses } from '@/lib/format'
import { today } from '@/lib/booking-rules'
import { percentText, ruleDays, rulesOfPlace } from '@/lib/seasons'
import { getFares } from '@/lib/trip-costs'
import { staysNear } from '@/lib/map-hotels'
import { getChosenStart } from '@/lib/start-choice'
import { readFoods, spotDetails } from '@/lib/spots'
import { formatDistance, hasPosition, spotsOf } from '@/lib/stays'
import { galleryOf, slidesOf } from '@/lib/slides'
import { nearestStation } from '@/lib/train-search'
import { getPartners, stayPhotos } from '@/lib/partner-stays'
import { getStations } from '@/lib/trains'
import { getCurrentUser } from '@/lib/user'
import { getVisitorPhotos } from '@/lib/visitor-photos'

export async function generateMetadata({ params }) {
  const place = await getDestination((await params).slug)
  return place ? { title: place.name, description: place.summary } : { title: 'Destination not found' }
}

// part: a main part of the page, with a line above it.
function Section({ id, title, part = false, children }) {
  return (
    <section id={id} className={`mt-12 scroll-mt-14 ${part ? 'border-t border-brand-100 pt-10' : ''}`}>
      <h2 className="mb-4 text-2xl font-bold">{title}</h2>
      {children}
    </section>
  )
}

function Fact({ icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <Icon name={icon} className="mt-0.5 size-6 text-bloom-600" />
      <div>
        <dt className="text-sm text-brand-900/75">{label}</dt>
        <dd className="font-semibold leading-snug">{children}</dd>
      </div>
    </div>
  )
}

const listClass = 'divide-y divide-brand-100 card'
const rowClass = 'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 p-4'

export default async function DestinationPage({ params }) {
  const place = await getDestination((await params).slug)
  if (!place) notFound()
  const [user, destinations, visitorPhotos] = await Promise.all([
    getCurrentUser(), getDestinations(), getVisitorPhotos({ destinationId: place.id, status: 'approved' }),
  ])
  const foods = readFoods(place.famous_food)
  const saved = user ? (await getFavoriteIds()).includes(place.id) : false
  const station = nearestStation(place, await getStations())
  // Partner hotels also bring a photo and their facilities.
  const partners = new Map((await getPartners())?.map((stay) => [stay.id, stay]))
  const stays = staysNear(place).map((stay) => {
    const partner = partners.get(stay.id)
    return partner ? { ...stay, photo: stayPhotos(partner)[0]?.url, roomTypes: partner.rooms.length } : stay
  })
  const nearby = nearestTo(place, destinations, 3)
  const [fares, chosenStart] = await Promise.all([getFares(), getChosenStart()])
  const costs = fares.costs.filter((cost) => cost.destination_id === place.id)
  const seasons = rulesOfPlace(fares.rules, place.id, today())

  // Spots come last, so their markers stay on top. With spots on the map, it opens close to them.
  const spots = place.attractions.filter(hasPosition)
  const points = [
    ...nearby.map(({ id, name, slug, latitude, longitude, distance }) => ({
      id, name, latitude, longitude, note: `${distance} km away`, href: `/destinations/${slug}`, outside: spots.length > 0,
    })),
    { id: place.id, name: place.name, latitude: place.latitude, longitude: place.longitude, note: place.district, highlight: true },
    ...spots.map(({ id, name, latitude, longitude }) => ({ id: `attraction-${id}`, spotId: id, name, latitude, longitude })),
  ]

  const gallery = galleryOf(place)
  const isAdmin = user?.role === 'admin'
  const showGallery = gallery.length > 1 || isAdmin
  const photosId = showGallery ? 'photos' : 'visitor-photos'
  const sections = [
    ['overview', 'Overview'],
    ...(place.attractions.length > 0 ? [['spots', 'Things to see']] : []),
    ['stays', 'Hotels'],
    ['getting-there', 'Getting there'],
    ...(showGallery || visitorPhotos ? [[photosId, 'Photos']] : []),
    ['reviews', 'Reviews'],
    ['ask', 'Ask us', true],
  ]
  const slides = slidesOf(place, visitorPhotos)
  const location = `${place.district} District, ${divisions[place.division]} Division`
  const back = <Link href="/" className="btn btn-secondary btn-small"><span aria-hidden="true">←</span> All destinations</Link>
  const actions = (
    <>
      <Link href={`/trips/new?place=${place.slug}`} className="btn btn-primary">Plan a trip here</Link>
      <Link href={`/journey?to=${place.slug}`} className="btn btn-secondary">How to get there</Link>
      <a href="#stays" className="btn btn-secondary">Hotels nearby</a>
      <a href="#ask" className="btn btn-secondary"><Icon name="question" />Ask us</a>
      {(gallery.length > 1 || visitorPhotos?.length > 0) && <a href={`#${photosId}`} className="btn btn-secondary">More photos</a>}
      <FavoriteButton place={place} saved={saved} loggedIn={Boolean(user)} />
    </>
  )

  return (
    <SpotProvider
      spots={spotDetails(place, visitorPhotos)} stays={stays}
      place={{ name: place.name, category: place.category.slug, foods }}
    >
      {slides.length > 0
        ? <PhotoHero photos={slides} name={place.name} location={location} top={back}>{actions}</PhotoHero>
        : (
          <header className="bleed -mt-8 bg-brand-50">
            <div className="wrap grid items-center gap-8 py-8 lg:grid-cols-2 lg:gap-12 lg:py-12">
              <div>
                {back}
                <h1 className="mt-5 break-words text-4xl font-bold sm:text-6xl">{place.name}</h1>
                <p className="mt-2 flex items-center gap-1.5 text-lg text-brand-900"><Icon name="pin" />{location}</p>
                <div className="mt-6 flex flex-wrap gap-3">{actions}</div>
              </div>
              <div className="relative aspect-[3/2] overflow-hidden rounded-3xl bg-brand-100">
                <CoverArt category={place.category.slug} seed={place.id} />
              </div>
            </div>
          </header>
        )}

      <dl className="mt-8 grid gap-5 min-[400px]:grid-cols-2 lg:grid-cols-4">
        <Fact icon="tag" label="Category">{place.category.name}</Fact>
        <Fact icon="season" label="Best time to visit">{place.best_season}</Fact>
        <Fact icon="money" label="Daily cost">{takaRange([place.daily_cost_bdt, place.daily_cost_max_bdt])}</Fact>
        <Fact icon="bed" label="Room per night">{takaRange([place.room_min_bdt, place.room_max_bdt])}</Fact>
      </dl>
      <SectionNav sections={sections} />

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <h2 id="overview" className="mb-4 scroll-mt-14 text-2xl font-bold">About {place.name}</h2>
          <p className="max-w-prose whitespace-pre-line text-lg leading-relaxed">{place.description}</p>
          <ul aria-label="Interests" className="mt-4 flex flex-wrap gap-2 text-sm">
            {place.tags.map(({ name }) => (
              <li key={name}>
                <Link href={`/?interest=${encodeURIComponent(name)}`} className="block rounded-full bg-brand-50 px-3.5 py-1.5 font-medium text-brand-900 hover:bg-brand-100">{name}</Link>
              </li>
            ))}
          </ul>

          <WhyVisit place={place} />
          <AskBanner place={place} />

          <Section title="Weather this week">
            <Suspense fallback={<p>Loading the forecast...</p>}><Weather place={place} /></Suspense>
          </Section>

          {place.visiting_tips && <Section title="Visiting tips"><p className="max-w-prose whitespace-pre-line">{place.visiting_tips}</p></Section>}

          <PlaceStory place={place} />

          {place.attractions.length > 0 && (
            <Section id="spots" title="Attractions" part>
              <p className="mb-4 -mt-2">Tap a spot to see its photos, famous food and more.</p>
              <SpotList />
            </Section>
          )}

          {foods.length > 0 && <Section title="Famous food"><FoodList foods={foods} /></Section>}

          {costs.length > 0 && (
            <Section id="fees" title="Entry fees and activities">
              <ul className={listClass}>
                {costs.map((cost) => (
                  <li key={cost.id} className={rowClass}>
                    <div>
                      <p className="font-medium">{cost.name}{!cost.in_budget && ' (optional)'}</p>
                      {cost.note && <p className="text-sm text-brand-900/75">{cost.note}</p>}
                      <p className="text-sm text-brand-900/75">{cost.checked_on ? `Checked on ${formatDay(cost.checked_on)}` : 'Not checked yet, so ask before you pay'}</p>
                    </div>
                    <p>{takaRange([cost.price_bdt, cost.price_max_bdt ?? cost.price_bdt])} {cost.seats ? `for up to ${cost.seats} people` : 'per person'}</p>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section id="stays" title="Nearest hotels and resorts" part>
            {stays.length === 0
              ? <p>No places to stay are listed yet.</p>
              : <NearestStays slug={place.slug} district={place.district} spots={spotsOf(place)} stays={stays} />}
          </Section>

          <Section id="getting-there" title="Getting there" part>
            {station && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 panel p-4">
                <p>Nearest railway station: <strong>{station.name}</strong>, {formatDistance(station.distance)} away in a straight line</p>
                <Link href={`/trains?to=d-${place.slug}`} className="btn btn-primary">Find trains</Link>
              </div>
            )}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 panel p-4">
              <p>Compare bus companies, fares and departure times</p>
              <Link href={`/buses?to=d-${place.slug}`} className="btn btn-primary">Find buses</Link>
            </div>
            <StartRoute place={{ slug: place.slug, name: place.name, latitude: place.latitude, longitude: place.longitude }} initialStart={chosenStart} />
            {place.transport_options.length === 0 ? <p>No transport is listed yet.</p> : (
              <ul className={listClass}>
                {place.transport_options.map((option) => (
                  <li key={option.id} className={rowClass}>
                    <div>
                      <p className="font-medium">{transportModes[option.mode]}: {option.operator}</p>
                      <p className="text-sm text-brand-900/75">{transportDetails(option)}</p>
                      {option.status !== 'on_time' && (
                        <p className="text-sm font-medium text-red-800">
                          {transportStatuses[option.status]}{option.status_note && `: ${option.status_note}`}
                        </p>
                      )}
                    </div>
                    <div className="sm:text-right">
                      <p>{taka(option.fare_bdt)}</p>
                      {option.status !== 'cancelled' && (
                        <Link href={`/book/transport/${option.id}`} aria-label={`Book ${option.operator}`} className="btn btn-soft btn-small mt-1.5">Book</Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {showGallery && (
            <Section id="photos" title="More photos" part>
              {gallery.length > 1 ? <PhotoMosaic photos={gallery} /> : <p>Visitors see this part when the place has two or more photos.</p>}
              {isAdmin && <p className="mt-4"><Link href={`/admin/destinations/${place.id}#photos`} className="btn btn-primary">Add photos</Link></p>}
            </Section>
          )}

          <VisitorPhotos place={place} user={user} approved={visitorPhotos} />
          <StoryLinks destinationId={place.id} />
          <Reviews place={place} user={user} />
          <AskUs place={place} user={user} start={chosenStart} />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-32">
          <section aria-label="Map" className="isolate h-72 overflow-hidden rounded-2xl border border-brand-100">
            <SpotMap points={points} />
          </section>
          {spots.length > 0 && <p className="-mt-3 text-sm text-brand-900/75">Tap a pink marker to see photos and food at that spot.</p>}
          <section className="card p-5">
            <h2 className="mb-2 text-lg font-bold">What it costs</h2>
            <p className="text-sm text-brand-900/75">
              Daily cost is per person: food {takaRange([place.food_min_bdt, place.food_max_bdt])} and local travel {takaRange([place.local_min_bdt, place.local_max_bdt])}. Entry fees are extra.{' '}
              {place.prices_checked_on ? `Prices checked on ${formatDay(place.prices_checked_on)}.` : 'Prices are estimates and can change.'}
            </p>
            <Link href={`/budget?place=${place.slug}`} className="btn btn-secondary mt-4 w-full">Estimate a whole trip</Link>
            {seasons.length > 0 && (
              <div className="mt-4 text-sm">
                <h3 className="mb-1 font-semibold">Room prices change:</h3>
                <ul className="space-y-1">
                  {seasons.map((rule) => (
                    <li key={rule.id}>
                      {rule.name} <strong>{percentText(rule.percent)}</strong> ({ruleDays(rule)})
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </aside>
      </div>

      <AskButton />
      <section className="mt-14 border-t border-brand-100 pt-10">
        <h2 className="mb-6 text-2xl font-bold">Nearest destinations</h2>
        <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {nearby.map((other) => <DestinationCard key={other.id} place={other} note={`${other.distance} km away in a straight line`} />)}
        </ul>
      </section>
    </SpotProvider>
  )
}
