// A drawing of a hotel at night, for partner hotels. seed: decides which windows are lit, and the colours.
const looks = [
  { wall: '#176a78', side: '#115662', trim: '#ffb627', cloth: '#c81e5b' },
  { wall: '#8d2550', side: '#741b41', trim: '#ffd066', cloth: '#12798a' },
  { wall: '#2f7d5b', side: '#256549', trim: '#ffb627', cloth: '#c81e5b' },
]
const floors = [92, 128, 164, 200]

function Windows({ xs, ys, seed }) {
  return ys.flatMap((y, row) => xs.map((x, column) => {
    const lit = (seed * 7 + row * 5 + column * 3 + row * column) % 4 !== 0
    return (
      <g key={`${x} ${y}`}>
        <path d={`M${x} ${y}h22v24h-22z`} fill={lit ? '#ffd066' : '#0a323c'} />
        <path d={`M${x + 11} ${y}v24M${x - 2} ${y + 25.5}h26`} stroke="#05262e" strokeOpacity="0.45" strokeWidth="2" />
      </g>
    )
  }))
}

export default function HotelFront({ seed = 0, className = '' }) {
  const { wall, side, trim, cloth } = looks[seed % looks.length]
  return (
    <svg viewBox="0 0 440 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true" className={className}>
      <circle cx="372" cy="44" r="20" fill="#ffebb8" /><circle cx="364" cy="39" r="18" fill="#083a45" />
      <path d="M52 40h3v3h-3zM112 22h3v3h-3zM298 18h3v3h-3zM420 92h3v3h-3zM22 100h3v3h-3z" fill="#ffebb8" />
      <path d="M52 146h70v154H52zM318 126h70v174h-70z" fill={side} />
      <path d="M46 138h76v10H46zM318 118h76v10h-76z" fill={trim} />
      <path d="M116 76h208v224H116z" fill={wall} />
      <path d="M108 66h224v12H108z" fill={trim} />
      <path d="M176 38h88v28h-88z" fill="#05262e" /><path d="M180 42h80v20h-80z" fill="none" stroke={trim} strokeWidth="2" />
      {[196, 220, 244].map((x) => <path key={x} d={`m${x} 45 2 4.3 4.7 .6-3.5 3.2 .9 4.6-4.1-2.3-4.1 2.3 .9-4.6-3.5-3.2 4.7-.6z`} fill={trim} />)}
      <Windows xs={[132, 170, 248, 286]} ys={floors} seed={seed} />
      <Windows xs={[209]} ys={floors.slice(0, 3)} seed={seed + 1} />
      <Windows xs={[60, 92]} ys={[162, 198, 234]} seed={seed + 2} />
      <Windows xs={[326, 358]} ys={[142, 178, 214, 250]} seed={seed + 3} />
      <path d="M192 250h56v50h-56z" fill="#ffd066" /><path d="M220 250v50M212 274v8M228 274v8" stroke="#05262e" strokeWidth="2.5" />
      <path d="M180 226h80l10 22H170z" fill={cloth} /><path d="M196 226h16l-2 22h-18zM228 226h16l6 22h-20z" fill="#fff" opacity="0.85" />
      <path d="M132 256h40v26h-40zM268 256h40v26h-40z" fill="#ffd066" /><path d="M128 280h48v6h-48zM264 280h48v6h-48z" fill={trim} />
      <path d="M22 300c-14-26 2-46 14-46s28 20 14 46zM392 300c-16-30 2-52 16-52s32 22 16 52z" fill="#1c5b47" />
      <path d="M0 296h440v4H0z" fill="#05262e" />
    </svg>
  )
}
