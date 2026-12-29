import { ENOUGH_PHOTOS, photosOf } from './covers'

// More photos than this are only in the gallery further down the page.
const MAX_SLIDES = 8

const withDetails = (photo) => ({ ...photo, details: photo.credit && `Photo: ${photo.credit}` })

// The photos for "More photos": every photo that is not from a visitor.
export const galleryOf = (place) => photosOf(place).map(({ id, url, alt_text: caption, credit }) => withDetails({ id: `official-${id}`, url, caption, credit }))

// The photos for the slideshow of a place, the cover first. Approved visitor photos join if there are few.
// visitorPhotos: approved ones, or null.
export function slidesOf(place, visitorPhotos) {
  const official = galleryOf(place).slice(0, MAX_SLIDES)
  const visitors = (visitorPhotos ?? []).slice(0, Math.max(0, ENOUGH_PHOTOS - official.length)).map((photo) => withDetails({
    id: `visitor-${photo.id}`, url: photo.url, caption: photo.caption, credit: `${photo.author_name} (visitor)`,
  }))
  return [...official, ...visitors]
}
