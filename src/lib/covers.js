import library from './library-photos.json'

// With fewer uploaded photos of a place than this, free ones join them.
export const ENOUGH_PHOTOS = 6

// Free photos from Wikimedia Commons, kept in public/photos.
// Their licences ask us to name the photographer, which the About page and the photo itself do.
const libraryPhotos = (slug) => (library[slug] ?? []).map(({ file, alt, author, license }) => ({
  id: file, url: `/photos/${file}`, alt_text: alt, credit: `${author}, ${license}`,
}))

export const heroPhoto = libraryPhotos('hero')[0]

// Every photo of a place that is not from a visitor, the cover first: the uploaded ones, then free ones if there are few.
export function photosOf({ slug, images }) {
  const uploaded = images.toSorted((a, b) => b.is_cover - a.is_cover || a.id - b.id)
  return [...uploaded, ...libraryPhotos(slug).slice(0, Math.max(0, ENOUGH_PHOTOS - uploaded.length))]
}

// The main photo of a place, or undefined.
export const coverOf = (place) => photosOf(place)[0]

// The places on the cover of the home page, in this order. Their main photos are wide and large enough for it.
const homeSlugs = [
  'coxs-bazar', 'sreemangal', 'lalbagh-fort', 'jaflong', 'saint-martins-island', 'sixty-dome-mosque', 'ratargul-swamp-forest',
  'bhimruli-floating-market', 'paharpur-buddhist-vihara', 'tanguar-haor', 'sajek-valley', 'birishiri', 'rangamati-kaptai-lake',
]

// The cover photos of the home page. places: all published places.
export function homeSlides(places) {
  const slides = homeSlugs.map((slug) => places.find((place) => place.slug === slug)).filter((place) => place && coverOf(place))
    .map((place) => ({ ...coverOf(place), name: place.name, href: `/destinations/${place.slug}` }))
  return [heroPhoto, ...slides].map(({ url, credit, name, href }) => ({ url, credit, name, href }))
}

export const photoCredits = Object.values(library).flat()
