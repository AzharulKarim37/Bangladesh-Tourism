// A drawing of a hotel room, for rooms without a photo. seed: picks the colours.
const looks = [['#0f6674', '#ffb627', '#dfe9ea'], ['#a5154a', '#ffd066', '#fdebf2'], ['#083a45', '#f59f00', '#fff7e2']]

export default function RoomArt({ seed = 0 }) {
  const [cloth, lamp, wall] = looks[seed % looks.length]
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="absolute inset-0 size-full">
      <path d="M0 0h600v400H0z" fill={wall} />
      <path d="M0 310h600v90H0z" fill="#c99a6b" />
      <path d="M60 50h170v150H60z" fill="#9fd4e0" />
      <circle cx="185" cy="95" r="20" fill="#ffd066" />
      <path d="m60 170 50-45 45 35 35-25 40 35v30H60z" fill="#2f7d5b" />
      <path d="M60 50h170v150H60zM145 50v150M60 125h170" fill="none" stroke="#fff" strokeWidth="9" />
      <path d="M42 42h26v176H42zM222 42h26v176h-26z" fill={cloth} opacity="0.85" />
      <path d="M330 75h130v80H330z" fill="#fff" /><path d="m340 145 35-40 25 22 20-14 30 32z" fill={cloth} opacity="0.7" />
      <rect x="270" y="190" width="250" height="110" rx="14" fill="#7a4d2b" />
      <rect x="250" y="260" width="290" height="70" rx="12" fill="#fff" />
      <rect x="290" y="228" width="95" height="44" rx="14" fill="#f2f7f7" /><rect x="405" y="228" width="95" height="44" rx="14" fill="#f2f7f7" />
      <path d="M250 285h290v45a12 12 0 0 1-12 12H262a12 12 0 0 1-12-12z" fill={cloth} />
      <path d="M250 285h290v12H250z" fill={lamp} />
      <path d="M262 342h14v18h-14zM514 342h14v18h-14z" fill="#5b3820" />
      <rect x="548" y="270" width="46" height="75" rx="5" fill="#7a4d2b" /><path d="M568 235h6v35h-6z" fill="#5b3820" /><path d="m553 235 8-34h20l8 34z" fill={lamp} />
      <ellipse cx="395" cy="375" rx="170" ry="14" fill={lamp} opacity="0.55" />
    </svg>
  )
}
