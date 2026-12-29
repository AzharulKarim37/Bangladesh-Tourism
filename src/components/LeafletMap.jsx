'use client'

import 'leaflet/dist/leaflet.css'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect } from 'react'
import { divIcon } from 'leaflet'
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet'

const BANGLADESH = [[20.6, 88.0], [26.6, 92.7]]

function FitToPoints({ points, maxZoom }) {
  const map = useMap()
  useEffect(() => {
    const inView = points.filter(({ outside }) => !outside)
    const bounds = inView.length ? inView.map((point) => [point.latitude, point.longitude]) : BANGLADESH
    map.fitBounds(bounds, { padding: [30, 30], maxZoom, animate: false })
  }, [map, points, maxZoom])
  return null
}

// Keeps the size of the map while printing, because new map pictures cannot load in time.
function PrintSize() {
  const map = useMap()
  useEffect(() => {
    const box = map.getContainer()
    const keep = () => { box.style.width = `${box.offsetWidth}px` }
    const release = () => { box.style.width = '' }
    window.addEventListener('beforeprint', keep)
    window.addEventListener('afterprint', release)
    return () => {
      window.removeEventListener('beforeprint', keep)
      window.removeEventListener('afterprint', release)
    }
  }, [map])
  return null
}

const numberIcon = (number) => divIcon({
  className: '',
  html: `<span class="flex size-7 items-center justify-center rounded-full border-2 border-white bg-[#0b4d5a] text-xs font-bold text-white shadow">${Number(number)}</span>`,
  iconSize: [28, 28],
})

// A small sign with text, such as a distance. The text is set as text, so names cannot add HTML.
function labelIcon(text) {
  const sign = document.createElement('span')
  sign.className = 'block w-max max-w-48 -translate-x-1/2 -translate-y-1/2 truncate rounded-full border-2 border-white bg-[#0b4d5a] px-2 py-0.5 text-xs font-bold text-white shadow'
  sign.textContent = text
  return divIcon({ className: '', html: sign, iconSize: [0, 0] })
}

function Point({ point: { name, latitude, longitude, note, href, highlight, number, label, spotId, image, food, linkText = 'View details' }, onSpot }) {
  const popup = (
    <Popup>
      {image && <span className="relative mb-2 block h-28 w-52 overflow-hidden rounded-lg"><Image src={image.url} alt={image.alt_text} fill sizes="208px" className="object-cover" /></span>}
      <strong>{name}</strong>
      {note && <><br />{note}</>}
      {food && <><br />Famous food: {food}</>}
      {href && <><br />{href.startsWith('/') ? <Link href={href}>{linkText}</Link> : <a href={href} target="_blank" rel="noopener noreferrer nofollow">{linkText}</a>}</>}
    </Popup>
  )
  if (number) return <Marker position={[latitude, longitude]} icon={numberIcon(number)} alt={name}>{popup}</Marker>
  if (label) return <Marker position={[latitude, longitude]} icon={labelIcon(label)} alt={name}>{popup}</Marker>
  // A spot opens its details instead of a small popup.
  if (spotId && onSpot) {
    return (
      <CircleMarker
        center={[latitude, longitude]} radius={10} eventHandlers={{ click: () => onSpot(spotId) }}
        pathOptions={{ color: '#fff', weight: 3, fillColor: '#c81e5b', fillOpacity: 1 }}
      >
        <Tooltip>{name}</Tooltip>
      </CircleMarker>
    )
  }
  return (
    <CircleMarker
      center={[latitude, longitude]}
      radius={highlight ? 11 : 8}
      pathOptions={{ color: highlight ? '#05262e' : '#fff', weight: highlight ? 3 : 2, fillColor: highlight ? '#ffb627' : '#0b4d5a', fillOpacity: 1 }}
    >
      {popup}
    </CircleMarker>
  )
}

// points: [{ id, name, latitude, longitude, note, href, linkText, highlight, number, label, spotId, image, food, outside }]
// Points that are `outside` do not change the area shown at first.
// onSpot(spotId) runs when a point with a spotId is tapped.
// lines: [{ positions: [[latitude, longitude]], dashed, color, weight, opacity }]
export default function LeafletMap({ points, lines = [], maxZoom = 11, onSpot }) {
  return (
    <MapContainer bounds={BANGLADESH} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <FitToPoints points={points} maxZoom={maxZoom} />
      <PrintSize />
      {lines.map(({ positions, dashed, color = '#c81e5b', weight = dashed ? 3 : 5, opacity = 0.75 }, index) => (
        <Polyline
          key={index}
          positions={positions}
          pathOptions={{ color, weight, opacity, dashArray: dashed ? '6 6' : null }}
          interactive={false}
        />
      ))}
      {points.map((point) => <Point key={point.id} point={point} onSpot={onSpot} />)}
    </MapContainer>
  )
}
