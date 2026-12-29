// The spots of a destination, as shown when a visitor taps one. No database access, so the browser can use it too.
import { hasPosition } from './stays'

// One food on each line, with an optional note after a colon.
export function readFoods(text) {
  return (text ?? '').split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    const [name, ...note] = line.split(':')
    return { name: name.trim(), note: note.join(':').trim() }
  }).filter(({ name }) => name)
}

// Official photos of the spot come first, then the ones visitors shared.
export function spotDetails(place, visitorPhotos) {
  return place.attractions.map((spot) => ({
    id: spot.id,
    name: spot.name,
    description: spot.description,
    openingHours: spot.opening_hours,
    entryFee: spot.entry_fee,
    foods: readFoods(spot.famous_food),
    latitude: spot.latitude,
    longitude: spot.longitude,
    onMap: hasPosition(spot),
    photos: [
      ...place.images.filter((image) => image.attraction_id === spot.id)
        .map(({ id, url, alt_text, credit }) => ({ id: `official-${id}`, url, text: alt_text, credit: credit && `Photo: ${credit}` })),
      ...(visitorPhotos ?? []).filter((photo) => photo.attraction?.id === spot.id)
        .map(({ id, url, caption, author_name }) => ({ id: `visitor-${id}`, url, text: caption, credit: `By ${author_name}` })),
    ],
  }))
}
