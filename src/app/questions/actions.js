'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { adminClient } from '@/lib/admin'
import { MAX_PEOPLE, today } from '@/lib/booking-rules'
import { databaseError, failed, invalid, saved } from '@/lib/form-state'
import { getPlan, getQuestion } from '@/lib/questions'
import { isStart } from '@/lib/starts'
import { createClient } from '@/lib/supabase/server'
import { MAX_DAYS, defaultTrip } from '@/lib/trip-options'
import { requireUser } from '@/lib/user'

const idSchema = z.coerce.number().int().positive()
const wholeNumber = (max) => z.coerce.number('Enter a number').int('Enter a whole number')
  .min(1, 'Must be at least 1').max(max, `Must be at most ${max.toLocaleString('en')}`)
const empty = z.literal('').transform(() => null)

const messageSchema = z.object({
  body: z.string().trim().min(1, 'Write your message').max(2000, 'Use at most 2,000 characters'),
})
const planSchema = messageSchema.extend({
  start_point: z.string().refine(isStart, 'Choose a town'),
  start_date: z.union([empty, z.iso.date('Enter a valid date').refine((date) => date >= today(), 'Choose today or a later day')]),
  days: wholeNumber(MAX_DAYS),
  travelers: wholeNumber(MAX_PEOPLE),
  budget: z.union([empty, wholeNumber(10_000_000)]),
})

const problems = {
  too_many_messages: 'You sent many messages in a short time. Please try again in an hour.',
  too_many_questions: 'You have 5 questions waiting for an answer. Please wait for those answers first.',
  unknown_place: 'This place is no longer listed.',
  unknown_question: 'This question no longer exists.',
  unusable_trip: 'This trip has no places yet, or it was deleted. Add a place to it first.',
}
const problemText = (error) => problems[error.message] ?? databaseError(error)

function refreshQuestions() {
  revalidatePath('/questions', 'layout')
  revalidatePath('/admin', 'layout')
}

// Sends the form as a new question about a place, or as a message in an existing question.
async function send({ questionId = null, placeId = null }, formData) {
  const wantsPlan = formData.get('wants_plan') === 'on'
  const result = (wantsPlan ? planSchema : messageSchema).safeParse(Object.fromEntries(formData))
  if (!result.success) return { state: invalid(formData, result.error) }

  const { body, start_point, start_date, days, travelers, budget } = result.data
  const supabase = await createClient()
  const { data: id, error } = await supabase.rpc('send_question', {
    p_question: questionId, p_destination: placeId, p_body: body, p_wants_plan: wantsPlan,
    p_start_point: start_point, p_start_date: start_date, p_days: days, p_travelers: travelers, p_budget: budget,
  })
  if (error) return { state: failed(formData, { error: problemText(error) }) }
  refreshQuestions()
  return { id }
}

export async function askQuestion(placeId, previousState, formData) {
  await requireUser('/questions')
  const { id, state } = await send({ placeId: idSchema.parse(placeId) }, formData)
  if (state) return state
  redirect(`/questions/${id}?sent=1`)
}

export async function replyToQuestion(questionId, previousState, formData) {
  await requireUser('/questions')
  const { state } = await send({ questionId: idSchema.parse(questionId) }, formData)
  return state ?? saved('Sent. You will see the answer here.')
}

// change: 'read' or 'closed' for the user, and also 'working' for admins. The database checks who may do what.
async function mark(questionId, change) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('mark_question', { p_question: idSchema.parse(questionId), p_change: change })
  return error ? { error: databaseError(error) } : {}
}

// Runs while the page is open, so it must not reload the page.
export async function markRead(questionId) {
  await requireUser('/questions')
  await mark(questionId, 'read')
}

export async function closeQuestion(questionId) {
  await requireUser('/questions')
  const result = await mark(questionId, 'closed')
  refreshQuestions()
  return result
}

export async function deleteQuestion(questionId) {
  await requireUser('/questions')
  const supabase = await createClient()
  const { error } = await supabase.rpc('delete_question', { p_question: idSchema.parse(questionId) })
  if (error) return { error: databaseError(error) }
  refreshQuestions()
  redirect('/questions')
}

// Creates a trip of the logged-in user. items: [{ destination_id, day_number, position, note }]
// entries: the schedule, or an empty list.
async function insertTrip(supabase, values, items, entries = []) {
  const { data: trip, error } = await supabase.from('itineraries').insert(values).select('id').single()
  if (error) return { error: databaseError(error) }
  if (items.length) {
    const { error: itemError } = await supabase.from('itinerary_items').insert(items.map((item) => ({ ...item, itinerary_id: trip.id })))
    if (itemError) {
      await supabase.from('itineraries').delete().eq('id', trip.id)
      return { error: databaseError(itemError) }
    }
  }
  if (entries.length) {
    const { error: entryError } = await supabase.from('itinerary_entries').insert(entries.map((entry) => ({ ...entry, itinerary_id: trip.id })))
    if (entryError) {
      await supabase.from('itineraries').delete().eq('id', trip.id)
      return { error: databaseError(entryError) }
    }
  }
  revalidatePath('/trips', 'layout')
  return { id: trip.id }
}

// Copies an attached plan into the user's own trips, where they can change it.
export async function savePlan(questionId, messageId) {
  await requireUser('/questions')
  const plan = await getPlan(String(idSchema.parse(questionId)), String(idSchema.parse(messageId)))
  if (!plan) return { error: 'This plan no longer exists.' }
  const { title, start_date, days, travelers, transport_mode, accommodation_type, travel_style, start } = plan
  const items = plan.items.filter((item) => item.place)
    .map(({ destination_id, day_number, position, note }) => ({ destination_id, day_number, position, note }))
  const entries = plan.entries.map(({ day_number, start_time, kind, title: name, details, cost_bdt, link }) => (
    { day_number, start_time, kind, title: name, details, cost_bdt, link }
  ))
  // Plans sent before 25_rich_plans.sql do not have these, and the columns may not exist yet.
  const extra = Object.fromEntries(['plan_intro', 'plan_bring', 'plan_notes', 'budget_note', 'own_costs'].filter((key) => plan[key]).map((key) => [key, plan[key]]))
  const trip = await insertTrip(
    await createClient(), { ...extra, title, start_date, start_point: start.slug, days, travelers, transport_mode, accommodation_type, travel_style }, items, entries,
  )
  if (trip.error) return trip
  redirect(`/trips/${trip.id}`)
}

// ---------- Admins ----------

// Starts a trip for this question in the admin's own trips, filled in with what the user asked for.
export async function startPlan(questionId) {
  const supabase = await adminClient()
  const question = await getQuestion(String(idSchema.parse(questionId)))
  if (!question) return { error: 'This question no longer exists.' }
  const { customer, destination } = question
  const trip = await insertTrip(supabase, {
    ...defaultTrip,
    title: [destination?.name ?? 'Trip', `plan for ${customer.name}`].join(': ').slice(0, 120),
    start_point: question.start_point ?? 'dhaka',
    start_date: question.start_date,
    days: question.days ?? defaultTrip.days,
    travelers: question.travelers ?? defaultTrip.travelers,
  }, destination ? [{ destination_id: destination.id, day_number: 1, position: 1, note: null }] : [])
  if (trip.error) return trip
  await mark(questionId, 'working')
  refreshQuestions()
  redirect(`/trips/${trip.id}?question=${question.id}`)
}

export async function markWorking(questionId) {
  await adminClient()
  const result = await mark(questionId, 'working')
  refreshQuestions()
  return result
}

const answerSchema = messageSchema.extend({ trip: z.union([empty, idSchema]) })

export async function answerQuestion(questionId, previousState, formData) {
  const supabase = await adminClient()
  const result = answerSchema.safeParse(Object.fromEntries(formData))
  if (!result.success) return invalid(formData, result.error)
  const { error } = await supabase.rpc('answer_question', {
    p_question: idSchema.parse(questionId), p_body: result.data.body, p_trip: result.data.trip,
  })
  if (error) return failed(formData, { error: problemText(error) })
  refreshQuestions()
  return saved('Your answer was sent. The user sees a notification.')
}
