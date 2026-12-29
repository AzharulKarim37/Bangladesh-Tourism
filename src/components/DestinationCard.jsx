import Image from 'next/image'
import Link from 'next/link'
import CoverArt from './CoverArt'
import { AverageRating } from './Rating'
import { spending } from '@/lib/budget'
import { coverOf } from '@/lib/covers'
import { divisions, takaRange } from '@/lib/format'

// trip: { budget, days } shows what a whole trip there costs.
export default function DestinationCard({ place, note, trip }) {
  const cover = coverOf(place)
  return (
    <li className="group relative flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-50">
        <div className="relative size-full transition-transform duration-500 motion-safe:group-hover:scale-105">
          {cover
            ? <Image src={cover.url} alt={cover.alt_text} fill sizes="(min-width: 640px) 400px, 100vw" className="object-cover" />
            : <CoverArt category={place.category.slug} seed={place.id} />}
        </div>
        <p className="absolute left-3 top-3 rounded-full bg-surface px-3 py-1 text-sm font-semibold">{place.category.name}</p>
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold leading-snug group-hover:text-bloom-600">
            {/* The link covers the whole card. */}
            <Link href={`/destinations/${place.slug}`} className="after:absolute after:inset-0 after:rounded-2xl">{place.name}</Link>
          </h2>
          <span className="shrink-0 text-sm"><AverageRating average={place.rating_average} count={place.review_count} /></span>
        </div>
        <p className="text-sm text-brand-900/75">{place.district}{divisions[place.division] !== place.district && `, ${divisions[place.division]}`}</p>
        <p className="mt-1.5 line-clamp-2">{place.summary}</p>
        {note && <p className="mt-2 text-sm font-semibold text-bloom-600">{note}</p>}
        {trip && (
          <div className="mt-2 rounded-xl bg-brand-50 px-3 py-2 text-sm">
            <p><strong className="text-base">{takaRange(trip.budget.total)}</strong> for {trip.days} {trip.days === 1 ? 'day' : 'days'}</p>
            <p>
              Fares {takaRange(trip.budget.lines.transport.range)}
              {trip.budget.nights > 0 && <>, rooms {takaRange(trip.budget.lines.rooms.range)}</>}
              , food, local travel and entry fees {takaRange(spending(trip.budget))}
            </p>
          </div>
        )}
        <p className="mt-2"><strong>{takaRange([place.daily_cost_bdt, place.daily_cost_max_bdt])}</strong> per day</p>
      </div>
    </li>
  )
}
