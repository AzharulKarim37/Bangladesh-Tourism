// The number of a step, in the shape of a door.
export default function StepMark({ children }) {
  return <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-t-lg rounded-b-sm bg-sun-400 text-base font-bold text-ink">{children}</span>
}
