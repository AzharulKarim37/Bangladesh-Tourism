'use server'

import { revalidatePath } from 'next/cache'
import { adminClient } from '@/lib/admin'
import { idSchema } from '@/lib/admin-schemas'
import { databaseError } from '@/lib/form-state'

const getSteps = (supabase, routeId) => supabase.from('local_steps')
  .select('*').eq('local_route_id', idSchema.parse(routeId)).order('position').order('id')

// Moves a step one place up (-1) or down (1), and numbers all steps of the route again.
export async function moveStep(routeId, stepId, direction) {
  const supabase = await adminClient()
  const { data: steps, error } = await getSteps(supabase, routeId)
  if (error) return { error: databaseError(error) }
  const from = steps.findIndex(({ id }) => id === stepId)
  const to = from + (direction < 0 ? -1 : 1)
  if (from === -1 || !steps[to]) return {}
  ;[steps[from], steps[to]] = [steps[to], steps[from]]
  const results = await Promise.all(steps.map(({ id }, index) => supabase.from('local_steps').update({ position: index + 1 }).eq('id', id)))
  const failure = results.find((result) => result.error)
  if (failure) return { error: databaseError(failure.error) }
  revalidatePath('/', 'layout')
  return {}
}

// The copy starts hidden, so visitors do not see it before it is changed.
export async function copyRoute(routeId) {
  const supabase = await adminClient()
  const [{ data: route, error }, { data: steps, error: stepError }] = await Promise.all([
    supabase.from('local_routes').select('*').eq('id', idSchema.parse(routeId)).single(),
    getSteps(supabase, routeId),
  ])
  if (error || stepError) return { error: databaseError(error || stepError) }

  const { id: oldId, ...values } = route
  const { data: copy, error: copyError } = await supabase.from('local_routes')
    .insert({ ...values, name: `Copy of ${values.name ?? `route ${oldId}`}`.slice(0, 80), is_active: false }).select('id').single()
  if (copyError) return { error: databaseError(copyError) }
  if (steps.length) {
    const rows = steps.map((step, index) => {
      const row = { ...step, local_route_id: copy.id, position: index + 1 }
      delete row.id
      return row
    })
    const { error: rowError } = await supabase.from('local_steps').insert(rows)
    if (rowError) return { error: databaseError(rowError) }
  }
  revalidatePath('/', 'layout')
  return {}
}
