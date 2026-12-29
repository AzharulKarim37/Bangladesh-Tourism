'use client'

export default function Stepper({ label, value, max, onChange }) {
  const button = 'flex size-11 cursor-pointer items-center justify-center rounded-full border border-brand-200 text-xl font-bold hover:bg-brand-50 disabled:cursor-default disabled:opacity-40'
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-2">
      <span className="font-medium">{label}</span>
      <span className="flex items-center gap-1">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= 1} onClick={() => onChange(value - 1)} className={button}>−</button>
        <output className="w-9 text-center font-bold tabular-nums">{value}</output>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)} className={button}>+</button>
      </span>
    </div>
  )
}
