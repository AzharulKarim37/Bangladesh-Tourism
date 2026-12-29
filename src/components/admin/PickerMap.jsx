'use client'

import 'leaflet/dist/leaflet.css'
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet'

function Clicks({ onPick }) {
  useMapEvents({ click: ({ latlng }) => onPick([latlng.lat, latlng.lng]) })
  return null
}

export default function PickerMap({ center, zoom, picked, onPick }) {
  return (
    <MapContainer center={center} zoom={zoom} className="h-full w-full cursor-crosshair">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <Clicks onPick={onPick} />
      {picked && <CircleMarker center={picked} radius={10} interactive={false} pathOptions={{ color: '#05262e', weight: 3, fillColor: '#ffb627', fillOpacity: 1 }} />}
    </MapContainer>
  )
}
