// Reads hotels from OpenStreetMap data. No imports, so scripts/update-map-hotels.mjs can use it too.
export const HOTEL_KINDS = 'hotel|resort|guest_house|motel|hostel'

// Student halls, staff quarters and government houses are on the map as places to stay, but tourists cannot book them.
const NOT_FOR_TOURISTS = new RegExp([
  'student', 'college', 'school', 'universit', 'institut', 'madras', '\\bhall\\b', '\\bPTI\\b', 'nursing', 'medical', 'hospital', 'dormitor', '\\bmess\\b',
  '\\bhostels?$', 'hostel \\(', '(boys|girls|ladies|female|women|working).*hostel', 'circuit house', 'worker', 'inspection', 'quarters?\\b', '\\boffice', 'police', '\\bbarrack',
  'd[ao]c?k ?-?b[au]n?g', 'power station', 'blood bank', 'upazill?a pari', 'ছাত্র', 'ছাত্রী', 'নিবাস', 'হোস্টেল', 'হোষ্টেল', 'সার্কিট', 'ডাক ?বাংলা', 'ডাকবাংলো', 'পরিদর্শন', 'কোয়ার্টার', 'কলেজ', 'বিশ্ববিদ্যালয়', 'মেস$',
  'girl', 'ladies', 'mohila', 'women', 'chh?atra', 'officer', 'clinic', 'pharmacy', 'মহিলা', 'হাসপাতাল', 'মাদ্রাসা',
].join('|'), 'i')

// Many private homes and food shops are marked as hotels on the map too. An admin can tell them apart, but a visitor
// cannot, so visitors only see names that say what they are, or that belong to a well-known hotel.
const CLEARLY_A_HOTEL = new RegExp([
  'hott?el', 'motel', 'ress?ort', 'guest ?house', 'rest ?house', '\\binn\\b', '\\blodge', 'cott?age', '\\bsuites?\\b', 'residen(ce|cy|tial)', 'retreat', 'regency', 'ab[ao]sh?ik', 'home ?stay',
  'হোটেল', 'মোটেল', 'রিসোর্ট', 'রিজোর্ট', 'গেস্ট ?হাউ', 'রেস্ট ?হাউ', 'কটেজ', 'আবাসিক',
  'radisson', 'westin', 'marriott', 'sheraton', 'intercontinental', 'meridien', 'renaissance', 'best ?western', 'amari dhaka', 'lakeshore', 'platinum grand', 'grace cox', 'windy terrace',
  '^(seagull|sea crown|sea princess|sea world|long beach|rose view|blue marine|purbani|coral blue|ocean valley|raintree)$',
].join('|'), 'i')
const FOOD_OR_SHOP = /restaur[ae]?nt|jhal bitan|restora|biri?y?ani|kabab|mejban|sweets|confection|\bstore|\bcafe\b|[bv]h?at g?h[ao]r|tea stall|রে[সষ]্টুরেন্ট|রেস্তোরা|বিরিয়ানি|ভাত/i

export const isClearlyAHotel = ({ name }) => CLEARLY_A_HOTEL.test(name) && (!FOOD_OR_SHOP.test(name) || /resort|residential|আবাসিক|রিসোর্ট/i.test(name))

function hotelType(kind, name) {
  if (kind === 'resort' || /\bresorts?\b|রিসোর্ট|রিজোর্ট/i.test(name)) return 'resort'
  return ['guest_house', 'hostel'].includes(kind) || /guest ?house|গেস্ট ?হাউ/i.test(name) ? 'guest_house' : 'hotel'
}

function readHotel({ type, id, tags, ...element }) {
  const { lat: latitude, lon: longitude } = element.center ?? element
  const name = (tags['name:en'] ?? tags.name).trim().slice(0, 120)
  const stars = Number.parseInt(tags.stars, 10)
  const website = tags.website ?? tags['contact:website'] ?? ''
  return {
    id: `${type}-${id}`,
    name,
    type: hotelType(tags.tourism ?? tags.leisure, name),
    stars: stars >= 1 && stars <= 5 ? stars : null,
    address: [tags['addr:street'], tags['addr:suburb']].filter(Boolean).join(', ').slice(0, 255),
    phone: (tags.phone ?? tags['contact:phone'] ?? '').split(';')[0].trim().slice(0, 30),
    website: /^https?:\/\//.test(website) && website.length <= 300 ? website : '',
    latitude,
    longitude,
  }
}

export function readHotels(elements) {
  const hotels = elements
    .filter(({ tags }) => !NOT_FOR_TOURISTS.test(`${tags.name}\n${tags['name:en'] ?? ''}`.replace(/\n$/, '')))
    .map(readHotel)
    .filter(({ name }) => name)
  // One number on several hotels is usually the person who drew the map, not the hotel.
  const uses = {}
  for (const { phone } of hotels) uses[phone] = (uses[phone] ?? 0) + 1
  return hotels.map((hotel) => (uses[hotel.phone] > 1 ? { ...hotel, phone: '' } : hotel))
}
