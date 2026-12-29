import { accommodationTypes, cityModes, divisions, stepModes, transportModes, transportStatuses, travelStyles } from '@/lib/format'
import { onlineMethods, paymentMethods } from '@/lib/payments'
import { roomKinds } from '@/lib/rooms'
import { ruleKinds } from '@/lib/seasons'
import { startOptions } from '@/lib/starts'

const entries = Object.entries

const foodField = (label, hint = '') => ({
  name: 'famous_food', label, type: 'textarea', rows: 3,
  hint: `One food on each line. A note can follow a colon, such as “Bogura doi: sweet yoghurt”.${hint}`,
})

const positionFields = (hint) => [
  { name: 'latitude', label: 'Latitude (optional)', inputMode: 'decimal', hint },
  { name: 'longitude', label: 'Longitude (optional)', inputMode: 'decimal' },
]

const styleField = {
  name: 'style', label: 'Class (optional)', type: 'select', options: entries(travelStyles),
  hint: 'Budget: non-AC bus, Shovan chair or deck. Standard: AC bus or Snigdha. Comfort: sleeper, AC seat or cabin. Leave empty for one fare for everyone',
}
const checkedField = (name = 'checked_on') => ({
  name, label: 'Prices checked on (optional)', type: 'date', hint: 'Visitors see “Real price” only when you enter the day you checked it',
})

export const destinationFields = (categories) => [
  { name: 'name', label: 'Name' },
  { name: 'category_id', label: 'Category', type: 'select', options: categories.map(({ id, name }) => [id, name]) },
  { name: 'division', label: 'Division', type: 'select', options: entries(divisions) },
  { name: 'district', label: 'District' },
  { name: 'summary', label: 'Short summary', wide: true, hint: 'One sentence, shown on the card' },
  { name: 'description', label: 'Description', type: 'textarea', rows: 6 },
  { name: 'why_visit', label: 'Why visit? (optional)', type: 'textarea', rows: 5, hint: 'One reason on each line: a short title, a colon, then one sentence, such as “Sunset over the sea: Watch it from the beach”. Three or four are enough' },
  { name: 'visiting_tips', label: 'Visiting tips (optional)', type: 'textarea' },
  { name: 'history', label: 'History (optional)', type: 'textarea', rows: 8, hint: 'Shown under “The story of …”. Start a new line for each paragraph' },
  { name: 'legend', label: 'Local legend (optional)', type: 'textarea', hint: 'Visitors see that this is a legend, not proven history' },
  { name: 'fun_facts', label: 'Did you know? (optional)', type: 'textarea', rows: 3, hint: 'One fact on each line' },
  { name: 'story_sources', label: 'Sources of the story (optional)', type: 'textarea', rows: 3, hint: 'One on each line: a name, then its web address, such as “Banglapedia https://en.banglapedia.org/”' },
  foodField('Famous food (optional)'),
  { name: 'best_season', label: 'Best time to visit', placeholder: 'November to March' },
  { name: 'tags', label: 'Interests', hint: 'Separate with commas, such as: hills, trekking, family' },
  { name: 'latitude', label: 'Latitude', inputMode: 'decimal', hint: 'Between 20 and 27' },
  { name: 'longitude', label: 'Longitude', inputMode: 'decimal', hint: 'Between 88 and 93' },
  { name: 'food_min_bdt', label: 'Food per person per day, lowest (৳)', inputMode: 'numeric', hint: 'Three simple meals' },
  { name: 'food_max_bdt', label: 'Food per person per day, highest (৳)', inputMode: 'numeric', hint: 'Three meals in good restaurants' },
  { name: 'local_min_bdt', label: 'Local travel per person per day, lowest (৳)', inputMode: 'numeric', hint: 'Shared rides there, not the way from other cities' },
  { name: 'local_max_bdt', label: 'Local travel per person per day, highest (৳)', inputMode: 'numeric', hint: 'Hired CNG or car. Add boats and tickets under “Entry fees and activities”' },
  { name: 'room_min_bdt', label: 'Room per night, cheapest (৳)', inputMode: 'numeric', hint: 'For a room for two. Do not add fares, which are counted separately' },
  { name: 'room_max_bdt', label: 'Room per night, most expensive (৳)', inputMode: 'numeric', hint: 'What most visitors would pay at most' },
  { ...checkedField('prices_checked_on'), hint: 'The day you checked food, local travel and room prices. Until then visitors see them as estimates' },
  { name: 'is_published', label: 'Published', type: 'checkbox' },
]

export const attractionFields = [
  { name: 'name', label: 'Name', wide: true },
  { name: 'description', label: 'Description (optional)', type: 'textarea', rows: 2 },
  foodField('Famous food at this spot (optional)', ' If empty, visitors see the food of the whole destination.'),
  { name: 'opening_hours', label: 'Opening hours (optional)', placeholder: '10:00 to 17:00, closed on Sundays' },
  { name: 'entry_fee', label: 'Entry fee (optional)', placeholder: '৳20 per person' },
  ...positionFields('Add both to show it on the map'),
]

export const accommodationFields = [
  { name: 'name', label: 'Name' },
  { name: 'type', label: 'Type', type: 'select', options: entries(accommodationTypes) },
  { name: 'stars', label: 'Stars (optional)', type: 'select', options: [5, 4, 3, 2, 1].map((stars) => [stars, `${stars} star`]), hint: 'Leave empty if you are not sure' },
  { name: 'price_per_night_bdt', label: 'Price per night (৳)', inputMode: 'numeric', hint: 'For the cheapest room' },
  checkedField(),
  { name: 'address', label: 'Address (optional)' },
  { name: 'phone', label: 'Phone (optional)', type: 'tel' },
  { name: 'website', label: 'Website (optional)', type: 'url', placeholder: 'https://', hint: 'Visitors book the hotel here. Open the link first to check that it works', wide: true },
  { name: 'description', label: 'Description (optional)', type: 'textarea', rows: 2 },
  ...positionFields('Add both to show the distance to visitors'),
  { name: 'is_active', label: 'Show on the website', type: 'checkbox' },
]

const facilitiesField = (placeholder) => ({ name: 'facilities', label: 'Facilities (optional)', type: 'textarea', rows: 4, maxLength: 1000, hint: 'One on each line', placeholder })

export const partnerFields = [
  ...accommodationFields.filter(({ name }) => !['price_per_night_bdt', 'website', 'is_active'].includes(name)),
  { name: 'website', label: 'Website (optional)', type: 'url', placeholder: 'https://', hint: 'Only for you. Visitors book here' },
  { name: 'check_in_time', label: 'Check-in from', type: 'time' },
  { name: 'check_out_time', label: 'Check-out by', type: 'time' },
  facilitiesField('Free Wi-Fi\nSwimming pool\nRestaurant'),
  { name: 'house_rules', label: 'Rules and cancellation (optional)', type: 'textarea', maxLength: 2000, placeholder: 'Bring your national ID card. Couples need…' },
  { name: 'free_cancel_days', label: 'Free cancellation until (days before)', inputMode: 'numeric', hint: '0: until the day of check-in. Empty: the hotel decides each time' },
  { name: 'late_refund_percent', label: 'Refund after that (%)', inputMode: 'numeric', hint: 'How much of the payment a late canceller gets back. Empty: nothing' },
  { name: 'is_active', label: 'Show on the website', type: 'checkbox' },
]
export const newPartnerFields = (places) => [
  { name: 'destination_id', label: 'Destination', type: 'select', options: places.map(({ id, name }) => [id, name]), wide: true }, ...partnerFields,
]

export const roomFields = [
  { name: 'name', label: 'Type of room', placeholder: 'Deluxe sea view' },
  { name: 'kind', label: 'Kind of room (optional)', type: 'select', options: Object.entries(roomKinds), hint: 'Visitors search with this' },
  { name: 'has_ac', label: 'Air conditioning (optional)', type: 'select', options: [['true', 'AC'], ['false', 'Non-AC']] },
  { name: 'beds', label: 'Beds (optional)', placeholder: '1 double and 1 single bed' },
  { name: 'max_guests', label: 'Guests in one room', inputMode: 'numeric' },
  { name: 'numbers', label: 'Room numbers', type: 'textarea', rows: 2, placeholder: '501, 502, 503', hint: 'Visitors choose their room from these. For many rooms, write 501-510' },
  { name: 'total_rooms', label: 'Number of rooms (only without room numbers)', inputMode: 'numeric', hint: 'With room numbers, this is counted for you' },
  { name: 'price_bdt', label: 'Price per night (৳)', inputMode: 'numeric' },
  { name: 'weekend_price_bdt', label: 'Weekend price (৳, optional)', inputMode: 'numeric', hint: 'For Thursday and Friday nights' },
  facilitiesField('Balcony\nHot water\nBreakfast included'),
  { name: 'description', label: 'Description (optional)', type: 'textarea', rows: 2, maxLength: 1000 },
  { name: 'is_active', label: 'Show on the website', type: 'checkbox' },
]
export const deskFields = (rooms) => [
  { name: 'room_id', label: 'Type of room', type: 'select', options: rooms, wide: true },
  { name: 'check_in', label: 'Check-in', type: 'date' },
  { name: 'check_out', label: 'Check-out', type: 'date' },
  { name: 'rooms', label: 'Rooms', type: 'number', min: 1 },
  { name: 'guests', label: 'Guests', type: 'number', min: 1 },
  { name: 'room_numbers', label: 'Room numbers (optional)', placeholder: '501, 502', maxLength: 200, wide: true },
  { name: 'guest_name', label: 'Name of the guest', maxLength: 120 },
  { name: 'contact_phone', label: 'Phone number', type: 'tel' },
  { name: 'method', label: 'First half paid with', type: 'select', options: Object.entries(paymentMethods) },
  { name: 'reference', label: 'Transaction ID (optional)', maxLength: 40, autoComplete: 'off' },
  { name: 'guest_note', label: 'Requests (optional)', type: 'textarea', rows: 2, maxLength: 500 },
]
export const accountFields = [
  { name: 'method', label: 'Method', type: 'select', options: onlineMethods },
  { name: 'account', label: 'Number or bank account', placeholder: '01XXXXXXXXX (merchant)', maxLength: 200 },
  { name: 'holder', label: 'Name on the account (optional)', maxLength: 120 },
]
export const roomDayFields = (rooms) => [
  { name: 'room_id', label: 'Type of room', type: 'select', options: rooms, wide: true },
  { name: 'from', label: 'First night', type: 'date' },
  { name: 'to', label: 'Last night', type: 'date' },
  { name: 'price_bdt', label: 'Price per night (৳, optional)', type: 'number', min: 1, hint: 'Empty: the ordinary price' },
  { name: 'open_rooms', label: 'Rooms you can sell (optional)', type: 'number', min: 0, hint: 'Empty: all of them. 0 closes these days' },
]

export const placeCostFields = [
  { name: 'name', label: 'Name', wide: true, placeholder: 'Entry ticket' },
  { name: 'price_bdt', label: 'Price (৳)', inputMode: 'numeric', hint: 'For one person, or for the whole boat, jeep or guide' },
  { name: 'price_max_bdt', label: 'Highest price (৳, optional)', inputMode: 'numeric' },
  { name: 'seats', label: 'People per boat, jeep or guide (optional)', inputMode: 'numeric', hint: 'Only if the price is for the whole group' },
  checkedField(),
  { name: 'note', label: 'Note for visitors (optional)', wide: true },
  { name: 'in_budget', label: 'Count it in every budget', type: 'checkbox' },
]

export const priceRuleFields = (places) => [
  { name: 'name', label: 'Name', placeholder: 'Winter peak', hint: 'Visitors see this name in their budget' },
  { name: 'destination_id', label: 'Destination (optional)', type: 'select', options: places.map(({ id, name }) => [id, name]), hint: 'Leave empty for every destination' },
  { name: 'kind', label: 'When', type: 'select', options: entries(ruleKinds) },
  { name: 'percent', label: 'Change in percent', placeholder: '30', hint: '30 means 30% more than an ordinary night, and -20 means 20% less' },
  { name: 'first_day', label: 'First night', type: 'date', hint: 'Not needed for a weekend' },
  { name: 'last_day', label: 'Last night', type: 'date', hint: 'Can be in the next year' },
  { ...checkedField(), hint: 'Until you enter a day, visitors see this change as an estimate' },
  { name: 'every_year', label: 'Same dates every year', type: 'checkbox' },
  { name: 'is_active', label: 'Use in budgets', type: 'checkbox' },
]

export const transportFields = [
  { name: 'mode', label: 'Type', type: 'select', options: entries(transportModes) },
  { name: 'operator', label: 'Operator' },
  { name: 'origin', label: 'From' },
  { name: 'departure_time', label: 'Departure time (optional)', type: 'time' },
  { name: 'duration_minutes', label: 'Travel time in minutes (optional)', inputMode: 'numeric' },
  styleField,
  { name: 'fare_bdt', label: 'Fare (৳)', inputMode: 'numeric' },
  checkedField(),
  { name: 'status', label: 'Status', type: 'select', options: entries(transportStatuses) },
  { name: 'status_note', label: 'Status note (optional)' },
  { name: 'is_active', label: 'Show on the website', type: 'checkbox' },
]

const minutesField = { name: 'duration_minutes', label: 'Travel time in minutes (optional)', inputMode: 'numeric' }
const fareHint = 'Leave empty if you do not know it yet'

const highestFare = { name: 'fare_max_bdt', label: 'Highest fare (৳, optional)', inputMode: 'numeric', hint: 'When the fare varies, such as AC and non-AC' }

export const cityLinkFields = [
  { name: 'town_a', label: 'Between', type: 'select', options: startOptions },
  { name: 'town_b', label: 'And', type: 'select', options: startOptions },
  { name: 'mode', label: 'Type', type: 'select', options: entries(cityModes) },
  { name: 'operator', label: 'Company (optional)' },
  styleField,
  { name: 'fare_bdt', label: 'Fare per person (৳)', inputMode: 'numeric', hint: fareHint },
  highestFare,
  checkedField(),
  minutesField,
  { name: 'note', label: 'Note for visitors (optional)' },
  { name: 'departures_a', label: 'Leaves the first town at (optional)', placeholder: '08:00, 21:30', hint: 'Separate times with commas' },
  { name: 'departures_b', label: 'Leaves the second town at (optional)', placeholder: '08:00, 21:30' },
  { name: 'is_active', label: 'Show on the website', type: 'checkbox' },
]

export const busRouteFields = [
  { name: 'town_a', label: 'Between', type: 'select', options: startOptions },
  { name: 'town_b', label: 'And', type: 'select', options: startOptions },
  minutesField,
  { name: 'is_active', label: 'Show on the website', type: 'checkbox' },
]

export const busServiceFields = (a, b) => [
  { name: 'company', label: 'Company', wide: true },
  { name: 'nonac_fare', label: 'Non-AC fare (৳, optional)', inputMode: 'numeric' },
  { name: 'nonac_fare_max', label: 'Highest non-AC fare (৳, optional)', inputMode: 'numeric', hint: 'Only if the fare varies' },
  { name: 'ac_fare', label: 'AC fare (৳, optional)', inputMode: 'numeric' },
  { name: 'ac_fare_max', label: 'Highest AC fare (৳, optional)', inputMode: 'numeric', hint: 'Such as business class' },
  { name: 'first_a', label: `First bus from ${a} (optional)`, type: 'time' },
  { name: 'last_a', label: `Last bus from ${a} (optional)`, type: 'time' },
  { name: 'first_b', label: `First bus from ${b} (optional)`, type: 'time' },
  { name: 'last_b', label: `Last bus from ${b} (optional)`, type: 'time' },
  { name: 'counters', label: 'Counters and phone numbers (optional)', type: 'textarea', rows: 3 },
  { name: 'website', label: 'Website (optional)', type: 'url', placeholder: 'https://', wide: true },
  { name: 'status', label: 'Status', type: 'select', options: entries(transportStatuses) },
  { name: 'status_note', label: 'Status note (optional)', placeholder: 'Road closed by flooding' },
  checkedField(),
  { name: 'needs_check', label: 'Warn visitors that sources disagree', type: 'checkbox' },
  { name: 'is_active', label: 'Show on the website', type: 'checkbox' },
]

export const localRouteFields = [
  { heading: 'Where the route starts', about: 'This is the last big city before the destination, not the visitor’s home town.' },
  { name: 'town', label: 'Nearest big city', required: true, type: 'select', options: startOptions, hint: 'Where the bus or train from other towns stops. For Jaflong, choose Sylhet. For Abua Para, choose Bandarban' },
  { name: 'arrive_by', label: 'How visitors reach this city', required: true, type: 'select', options: entries(cityModes), hint: 'Visitors who come this way see the route. If buses and trains both go there, copy the route and choose the other one' },
  { name: 'start_name', label: 'Exact starting point in the city', required: true, wide: true, placeholder: 'Sylhet railway station', hint: 'The station, bus stand, airport or launch terminal where visitors get off' },
  { heading: 'What visitors read', about: 'You can leave both empty.' },
  { name: 'name', label: 'Route name (optional)', placeholder: 'via Bondor', hint: 'If empty, visitors see the names of the stops' },
  { name: 'note', label: 'Note for visitors (optional)', placeholder: 'Bring your ID card for the check post' },
  { heading: 'Starting point on the map (optional)', about: 'Use the map button, and the two numbers are filled in for you. If empty, the map starts in the city centre.' },
  ...positionFields(),
  { heading: 'Ready for visitors?', about: 'You can hide the route until its steps are finished.' },
  { name: 'is_active', label: 'Show on the website', type: 'checkbox' },
]

export const localStepFields = [
  { heading: 'The ride', about: 'One step is one vehicle. If visitors change to another vehicle, add another step.' },
  { name: 'to_name', label: 'Where this vehicle stops', required: true, placeholder: 'Bondor', hint: 'The next place where visitors get off. The last step must end at the destination' },
  { name: 'mode', label: 'Vehicle', required: true, type: 'select', options: entries(stepModes).filter(([mode]) => !['train', 'flight', 'launch'].includes(mode)), hint: 'Choose Local transport for a mix, such as a bus or a jeep' },
  { heading: 'Price', about: 'Without a fare, visitors see “Fare not added yet”.' },
  { name: 'fare_bdt', label: 'Fare (৳)', inputMode: 'numeric', placeholder: '150', hint: 'For one person, or for the whole vehicle if you fill in the last box. Enter 0 if it is free' },
  { ...highestFare, hint: 'Only if the fare changes, such as ৳150 to ৳200' },
  { name: 'seats', label: 'People per vehicle (optional)', inputMode: 'numeric', placeholder: '5', hint: 'Only if visitors hire the whole vehicle, such as a CNG for 5 people' },
  { heading: 'Time', about: 'Without a travel time, visitors see “Travel time not complete” and no arrival time.' },
  { ...minutesField, label: 'Travel time in minutes', placeholder: '90', hint: 'For 1 hour 30 minutes, enter 90' },
  { name: 'every_minutes', label: 'Leaves every … minutes (optional)', inputMode: 'numeric', placeholder: '20', hint: 'How long visitors may wait for the next one' },
  { name: 'first_time', label: 'First vehicle of the day (optional)', type: 'time', hint: 'Fill in both times, or neither' },
  { name: 'last_time', label: 'Last vehicle of the day (optional)', type: 'time', hint: 'Visitors are warned if they come too late' },
  { heading: 'More help (optional)' },
  { name: 'note', label: 'Note for visitors (optional)', wide: true, placeholder: 'Agree on the fare before you get in' },
  ...positionFields('Of the place where this vehicle stops. Use the map button below'),
]
