'use client'

import dynamic from 'next/dynamic'

// Leaflet needs the browser, so the map is left out of the server render.
const Map = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => <p className="p-4 text-sm text-brand-900/75">Loading map…</p>,
})

export default Map
