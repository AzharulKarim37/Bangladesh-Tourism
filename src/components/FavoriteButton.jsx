import Link from 'next/link'
import SubmitButton from './SubmitButton'
import { setFavorite } from '@/app/destinations/actions'

export default function FavoriteButton({ place, saved, loggedIn }) {
  if (!loggedIn) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(`/destinations/${place.slug}`)}`}
        className="btn btn-secondary"
      >
        ♡ Log in to save
      </Link>
    )
  }
  return (
    <form action={setFavorite}>
      <input type="hidden" name="destination_id" value={place.id} />
      <input type="hidden" name="slug" value={place.slug} />
      <input type="hidden" name="save" value={saved ? 'no' : 'yes'} />
      <SubmitButton variant="secondary">{saved ? '♥ Remove from favorites' : '♡ Save to favorites'}</SubmitButton>
    </form>
  )
}
