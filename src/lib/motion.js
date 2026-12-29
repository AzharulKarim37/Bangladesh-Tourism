// Whether the visitor's device asks for less movement, for useSyncExternalStore.
const reducedMotion = '(prefers-reduced-motion: reduce)'
export const stillMotion = () => matchMedia(reducedMotion).matches
export function watchMotion(callback) {
  const query = matchMedia(reducedMotion)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}
