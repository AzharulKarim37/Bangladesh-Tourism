const paths = {
  pin: <><path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  down: <path d="m6 9 6 6 6-6" />,
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  photo: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="8.5" cy="10" r="1.5" /><path d="m4 17 5-4 3 2.5 4-4.5 4.5 5" /></>,
  filter: <path d="M4 7h9m5 0h2M4 17h2m5 0h9M13 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0ZM6 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0Z" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  // Kinds of places
  hills: <path d="m2.5 19 6.5-11 4 6.5L15.5 11l6 8Z" />,
  beach: <><circle cx="12" cy="8" r="3.5" /><path d="M3 15c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 19.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" /></>,
  forest: <path d="m12 3 5 7h-2.5l4 6h-13l4-6H7ZM12 16v5" />,
  water: <path d="M3 8c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 13c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 18c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" />,
  heritage: <path d="M3.5 9 12 4l8.5 5ZM5.5 9v8m4.5-8v8m4-8v8m4.5-8v8M3.5 20h17" />,
  religious: <path d="M5 20v-7h14v7M7 13c0-4 5-4.5 5-8 0 3.5 5 4 5 8M10 20v-3a2 2 0 0 1 4 0v3M3 20h18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4m8-4v4m-8.5 8.5 3 2.5 5.5-5" /></>,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3 19.5c0-3.5 2.5-5.5 6-5.5s6 2 6 5.5M15.5 5a3.2 3.2 0 0 1 0 6M17.5 14.3c2.200.7 3.5 2.500 3.500 5.200" /></>,
  wifi: <path d="M3 9.500a13 13 0 0 1 18 0M6 13a8.500 8.500 0 0 1 12 0M9 16.300a4.300 4.300 0 0 1 6 0M12 19.500h.01" />,
  snow: <path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  season: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  money: <><rect x="3" y="6" width="18" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.5" /><path d="M6.5 12h.01M17.5 12h.01" /></>,
  bed: <path d="M3 18V7m0 8h18v3m0-3v-2a3 3 0 0 0-3-3h-7v5M7.5 12.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z" />,
  tag: <><path d="M4 4h7.5l8.5 8.5-7.5 7.5L4 11.5Z" /><path d="M8 8h.01" /></>,
  phone: <path d="M6 3h3l1.5 5L8 9.5a12 12 0 0 0 6.5 6.5L16 13.5l5 1.5v3a3 3 0 0 1-3 3C10.3 21 3 13.7 3 6a3 3 0 0 1 3-3Z" />,
  route: <><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="6" r="2.5" /><path d="M8.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" /></>,
  flag: <path d="M6 21V4h11l-2 4 2 4H6" />,
  star: <path d="m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.7-5 2.7 1.1-5.5L4 9.7 9.6 9Z" />,
  food: <path d="M4 12h16a8 8 0 0 1-5 7.4V20H9v-.6A8 8 0 0 1 4 12ZM8.5 9c-1.5-1.5 1-2.5 0-4M12.5 9c-1.5-1.5 1-2.5 0-4" />,
  // Vehicles
  bus: <><rect x="4" y="4" width="16" height="13" rx="2.5" /><path d="M4 11h16M8 17v2.5M16 17v2.5M8 14h.01M16 14h.01" /></>,
  train: <><rect x="5" y="3" width="14" height="14" rx="3" /><path d="M5 10h14M9 13.5h.01M15 13.5h.01M8.5 17 6 21M15.5 17l2.5 4" /></>,
  flight: <path d="M10.5 21 12 15l-7 1.5V14l7-4V5a1.5 1.5 0 0 1 3 0v5l5 3v2.5L15 14.5V19l2 1.5V22l-3.5-1Z" />,
  launch: <><path d="M3 14h18l-3 5.5H6ZM6 14v-4h12v4M9 10V6h6v4M12 6V3" /></>,
  car: <><path d="M3 16v-3.5l3-1.5 2-4h8l2.5 4 2.5 1.5V16Z" /><circle cx="7.5" cy="16.5" r="2" /><circle cx="16.5" cy="16.5" r="2" /></>,
  van: <><path d="M3 16V7h11l4 4 3 1.5V16ZM3 11.5h15M9 7v4.5" /><circle cx="7.5" cy="16.5" r="2" /><circle cx="16.5" cy="16.5" r="2" /></>,
  threeWheeler: <><path d="M4 16V9a4 4 0 0 1 4-4h6l4 6 2 2v3ZM4 11h14M11 5v6" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></>,
  rickshaw: <><circle cx="6" cy="16.5" r="3" /><circle cx="18" cy="16.5" r="3" /><path d="M6 16.5 9 9h4l3 7.5H9.5M8 6h2l-1 3M16 16.5V8h4" /></>,
  boat: <path d="M3 14c4 2.5 14 2.5 18 0-1 4-4 6-9 6s-8-2-9-6Zm5 1c0-6 8-6 8 0" />,
  book: <path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2Zm0 0v14" />,
  play: <path d="M8 5v14l11-7Z" />,
  pause: <path d="M9 5v14M15 5v14" />,
  grid: <><rect x="4" y="4" width="6.5" height="9" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="5" rx="1.5" /><rect x="4" y="16" width="6.5" height="4" rx="1.5" /><rect x="13.5" y="12" width="6.5" height="8" rx="1.5" /></>,
  expand: <path d="M14 4h6v6M10 20H4v-6M20 4l-6 6M4 20l6-6" />,
  question: <><path d="M4 5h16v11H11l-5 4v-4H4Z" /><path d="M10 8.7a2 2 0 1 1 2.8 2c-.5.2-.8.5-.8 1M12 13.6h.01" /></>,
  walk: <><circle cx="13" cy="4.5" r="1.8" /><path d="m9 21 2.5-6-1.5-3 1-4 3 2.5 3 .5M7.5 12 11 8m1.5 7 2.5 6" /></>,
}
const vehicles = { local: 'van', leguna: 'van', cng: 'threeWheeler', auto: 'threeWheeler' }

// A small line drawing next to text. It says nothing by itself, so screen readers skip it.
export default function Icon({ name, className = 'size-5' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[vehicles[name] ?? name]}
    </svg>
  )
}
