// A drawn cover for places without a photo. Each category has its own scene.
const scenes = {
  beach: ['#ffd066', '#ff8f6b', (
    <>
      <circle cx="225" cy="62" r="26" fill="#fff0c4" />
      <path d="M0 104h300v40H0Z" fill="#12798a" /><path d="M0 128c60-14 110 12 170 0s90-8 130 0v20H0Z" fill="#a4d3d6" />
      <path d="M0 142c80-16 160 10 300-4v62H0Z" fill="#ffebb8" />
      <path d="M62 168c0-44 6-72 22-98" stroke="#083a45" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M84 70c-26-20-48-12-58 8 22-8 38-8 58-8Zm0 0c-8-28-30-34-46-24 22 4 34 10 46 24Zm0 0c22-26 48-22 58-2-22-6-40-4-58 2Zm0 0c22 2 36 16 36 36-10-18-20-28-36-36Z" fill="#0b4d5a" />
    </>
  )],
  hills: ['#a4d3d6', '#fff7e2', (
    <>
      <circle cx="70" cy="58" r="22" fill="#ffb627" />
      <path d="M0 130 70 78l50 36 74-70 106 86v70H0Z" fill="#5fa9b0" /><path d="M0 160l84-52 70 46 66-42 80 44v44H0Z" fill="#0f6674" />
      <path d="M0 122c40-10 70 6 110 0s60-8 90 0 60 2 100-2v14c-50 6-80-4-120 2s-110 4-180 0Z" fill="#fff" opacity=".7" />
      <path d="M0 182c90-24 190-24 300-4v22H0Z" fill="#083a45" />
    </>
  )],
  forest: ['#ffebb8', '#8fc9b0', (
    <>
      <circle cx="210" cy="64" r="28" fill="#ffb627" />
      <path d="M0 116c30-34 60-30 84-8 24-34 62-32 86-2 26-30 70-26 130 6v88H0Z" fill="#2f8f78" />
      <path d="M0 146c24-28 52-26 74-6 26-30 58-26 80 0 28-28 80-26 146 4v56H0Z" fill="#0f5f52" />
      <path d="M52 200v-44M124 200v-48M214 200v-46" stroke="#05262e" strokeWidth="7" /><path d="M0 184h300v16H0Z" fill="#12798a" />
    </>
  )],
  water: ['#c81e5b', '#ffb627', (
    <>
      <circle cx="150" cy="96" r="34" fill="#ffd066" />
      <path d="M0 104c60-18 110-10 160-4s100-10 140-2v14H0Z" fill="#083a45" /><path d="M0 112h300v88H0Z" fill="#0f6674" />
      <path d="M118 122h64M128 134h44" stroke="#ffd066" strokeWidth="4" strokeLinecap="round" />
      <path d="M84 150c30 18 100 18 136-6-8 22-34 32-70 32s-60-8-66-26Z" fill="#05262e" /><path d="M116 160c2-28 60-30 64-2-20 6-44 6-64 2Z" fill="#ffb627" />
    </>
  )],
  heritage: ['#ffb627', '#fff0c4', (
    <>
      <path d="M0 160h300v40H0Z" fill="#a5154a" />
      <path d="M40 160V96h220v64Z" fill="#c8553d" /><path d="M40 96h220v10H40ZM54 84h34v12H54Zm158 0h34v12h-34Zm-97-4h70v16h-70Z" fill="#9c3a2b" />
      <path d="M118 80c0-28 14-34 32-46 18 12 32 18 32 46Z" fill="#c8553d" /><path d="M150 34V20" stroke="#9c3a2b" strokeWidth="4" />
      <path d="M132 160v-28c0-22 36-22 36 0v28Zm-70 0v-22c0-16 26-16 26 0v22Zm150 0v-22c0-16 26-16 26 0v22Z" fill="#05262e" />
    </>
  )],
  religious: ['#0f6674', '#a4d3d6', (
    <>
      <circle cx="238" cy="48" r="20" fill="#ffebb8" />
      <path d="M0 164h300v36H0Z" fill="#083a45" /><path d="M62 164v-50h176v50Z" fill="#fff7e2" />
      <path d="M108 114c-4-40 30-44 42-62 12 18 46 22 42 62Z" fill="#ffb627" /><path d="M150 52V36" stroke="#ffb627" strokeWidth="4" />
      <path d="M70 114c-2-22 12-24 18-34 6 10 20 12 18 34Zm124 0c-2-22 12-24 18-34 6 10 20 12 18 34Z" fill="#c81e5b" />
      <path d="M132 164v-26c0-20 36-20 36 0v26Zm-52 0v-20c0-14 24-14 24 0v20Zm116 0v-20c0-14 24-14 24 0v20Z" fill="#0b4d5a" />
    </>
  )],
}

// Skies for the second and third version of a scene.
const skies = { beach: [['#ff8f6b', '#ffebb8'], ['#a4d3d6', '#fff7e2']], hills: [['#ffd066', '#ffebb8'], ['#e8829f', '#ffebb8']], forest: [['#a4d3d6', '#ebf6f6'], ['#ffd066', '#fff7e2']], water: [['#12798a', '#ffd066'], ['#ff8f6b', '#ffebb8']], heritage: [['#e8829f', '#ffebb8'], ['#a4d3d6', '#fff7e2']], religious: [['#c81e5b', '#ffd066'], ['#ffb627', '#fff0c4']] }

// seed: any number, such as the id of a place, picks one of three versions.
export default function CoverArt({ category, seed = 0 }) {
  // New categories added by an admin use the hills.
  const key = Object.hasOwn(scenes, category) ? category : 'hills'
  const version = seed % 3
  const [firstTop, firstBottom, drawing] = scenes[key]
  const [top, bottom] = version ? skies[key][version - 1] : [firstTop, firstBottom]
  const id = `cover-${key}-${version}`
  return (
    <svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="size-full">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
      </defs>
      <rect width="300" height="200" fill={`url(#${id})`} />
      <g transform={version === 1 ? 'translate(300 0) scale(-1 1)' : undefined}>{drawing}</g>
    </svg>
  )
}
