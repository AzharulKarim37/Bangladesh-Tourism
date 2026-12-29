// The places a trip can start from: the main town of all 64 districts.
// Coordinates come from OpenStreetMap and github.com/nuhil/bangladesh-geocode.

const DEFAULT_START = 'dhaka'

// Remembers the town a visitor chose, so they choose it only once.
export const START_COOKIE = 'start'

const towns = {
  bagerhat: ['Bagerhat', 22.6555, 89.7942],
  bandarban: ['Bandarban', 22.1973, 92.2217],
  barguna: ['Barguna', 22.1591, 90.1178],
  barishal: ['Barishal', 22.7048, 90.3707],
  bhola: ['Bhola', 22.6891, 90.6406],
  bogura: ['Bogura', 24.8501, 89.3728],
  brahmanbaria: ['Brahmanbaria', 23.9691, 91.1105],
  chandpur: ['Chandpur', 23.226, 90.655],
  chapainawabganj: ['Chapainawabganj', 24.5965, 88.2775],
  chattogram: ['Chattogram', 22.3338, 91.8344],
  chuadanga: ['Chuadanga', 23.6437, 88.8464],
  coxsbazar: ["Cox's Bazar", 21.442, 91.9812],
  cumilla: ['Cumilla', 23.461, 91.1812],
  dhaka: ['Dhaka', 23.8103, 90.4125],
  dinajpur: ['Dinajpur', 25.6261, 88.6346],
  faridpur: ['Faridpur', 23.604, 89.8416],
  feni: ['Feni', 23.0068, 91.3965],
  gaibandha: ['Gaibandha', 25.3313, 89.548],
  gazipur: ['Gazipur', 23.9997, 90.4184],
  gopalganj: ['Gopalganj', 23.005, 89.8303],
  habiganj: ['Habiganj', 24.3875, 91.412],
  jamalpur: ['Jamalpur', 24.9256, 89.9437],
  jashore: ['Jashore', 23.1665, 89.2094],
  jhalokati: ['Jhalokati', 22.6426, 90.199],
  jhenaidah: ['Jhenaidah', 23.5447, 89.1732],
  joypurhat: ['Joypurhat', 25.1038, 89.0229],
  khagrachhari: ['Khagrachhari', 23.1078, 91.989],
  khulna: ['Khulna', 22.8172, 89.5638],
  kishoreganj: ['Kishoreganj', 24.434, 90.7857],
  kurigram: ['Kurigram', 25.813, 89.6431],
  kushtia: ['Kushtia', 23.8988, 89.1296],
  lakshmipur: ['Lakshmipur', 22.9445, 90.8276],
  lalmonirhat: ['Lalmonirhat', 25.9164, 89.4461],
  madaripur: ['Madaripur', 23.1675, 90.2047],
  magura: ['Magura', 23.4881, 89.4202],
  manikganj: ['Manikganj', 23.8696, 89.9995],
  meherpur: ['Meherpur', 23.7622, 88.6318],
  moulvibazar: ['Moulvibazar', 24.4881, 91.763],
  munshiganj: ['Munshiganj', 23.5484, 90.535],
  mymensingh: ['Mymensingh', 24.7482, 90.4099],
  naogaon: ['Naogaon', 24.8073, 88.9445],
  narail: ['Narail', 23.175, 89.505],
  narayanganj: ['Narayanganj', 23.6237, 90.4988],
  narsingdi: ['Narsingdi', 23.9197, 90.7153],
  natore: ['Natore', 24.4132, 88.9867],
  netrakona: ['Netrakona', 24.8846, 90.7328],
  nilphamari: ['Nilphamari', 25.9339, 88.8535],
  noakhali: ['Noakhali', 22.8642, 91.1001],
  pabna: ['Pabna', 24.0068, 89.2448],
  panchagarh: ['Panchagarh', 26.3319, 88.5559],
  patuakhali: ['Patuakhali', 22.359, 90.3311],
  pirojpur: ['Pirojpur', 22.5786, 89.9692],
  rajbari: ['Rajbari', 23.7539, 89.6478],
  rajshahi: ['Rajshahi', 24.3716, 88.5921],
  rangamati: ['Rangamati', 22.6509, 92.1814],
  rangpur: ['Rangpur', 25.757, 89.2415],
  satkhira: ['Satkhira', 22.7167, 89.075],
  shariatpur: ['Shariatpur', 23.2133, 90.3481],
  sherpur: ['Sherpur', 25.0228, 90.015],
  sirajganj: ['Sirajganj', 24.4572, 89.7057],
  sunamganj: ['Sunamganj', 25.0671, 91.3986],
  sylhet: ['Sylhet', 24.8992, 91.8685],
  tangail: ['Tangail', 24.2507, 89.9151],
  thakurgaon: ['Thakurgaon', 26.0326, 88.4628],
}

export const startOptions = Object.entries(towns).map(([slug, [name]]) => [slug, name])
export const isStart = (slug) => typeof slug === 'string' && Object.hasOwn(towns, slug)

// Unknown values become the default. The id differs from every destination id.
export function findStart(slug) {
  const key = isStart(slug) ? slug : DEFAULT_START
  const [name, latitude, longitude] = towns[key]
  return { id: `start-${key}`, slug: key, name, latitude, longitude }
}
