import 'server-only'
import { cache } from 'react'
import { createClient } from './supabase/server'
import { getDestinations } from './destinations'
import { withPlaces } from './trips'

const LIMIT = 100
const MISSING_TABLE = 'PGRST205' // supabase/24_questions.sql has not run yet
const columns = '*, destination:destinations (id, name, slug), customer:profiles (name)'
const isId = (id) => /^\d{1,15}$/.test(id)

// The newest questions first, each with its first message. Null before the SQL file has run.
// Admins can read everyone's questions, so pages for one user must pass userId.
export async function getQuestions({ userId, status }) {
  const supabase = await createClient()
  let query = supabase.from('questions').select(`${columns}, messages:question_messages (id, body, from_team, has_plan:plan->days)`)
    .order('updated_at', { ascending: status === 'pending' })
    .order('id', { referencedTable: 'question_messages' }).limit(LIMIT)
  if (userId) query = query.eq('user_id', userId)
  if (status) query = query.eq('status', status)
  const { data, error } = await query
  if (error?.code === MISSING_TABLE) return null
  if (error) throw new Error(`Could not load questions: ${error.message}`)
  return data.map((question) => ({ ...question, hasPlan: question.messages.some((message) => message.has_plan !== null) }))
}

// One question with all its messages, or null. The database hides other people's questions, except from admins.
export const getQuestion = cache(async (id) => {
  if (!isId(id)) return null
  const supabase = await createClient()
  const { data, error } = await supabase.from('questions').select(`${columns}, messages:question_messages (*)`)
    .eq('id', id).order('id', { referencedTable: 'question_messages' }).maybeSingle()
  if (error && error.code !== MISSING_TABLE) throw new Error(`Could not load the question: ${error.message}`)
  return data ?? null
})

export const openPlan = async (plan) => withPlaces(plan, await getDestinations())

// The trip attached to a message, ready to show. Null when there is none, or the visitor may not see it.
export async function getPlan(questionId, messageId) {
  const message = (await getQuestion(questionId))?.messages.find(({ id }) => String(id) === messageId)
  return message?.plan ? openPlan(message.plan) : null
}

// How many answers the user has not opened, and for admins how many questions wait for an answer.
export async function countQuestions(user) {
  const supabase = await createClient()
  const count = async (query) => {
    const { count: total, error } = await query.limit(1)
    if (error && error.code !== MISSING_TABLE) throw new Error(`Could not count questions: ${error.message}`)
    return total ?? 0
  }
  const rows = () => supabase.from('questions').select('id', { count: 'exact' })
  const [answers, waiting] = await Promise.all([
    count(rows().eq('user_id', user.id).eq('user_unread', true)),
    user.role === 'admin' ? count(rows().eq('status', 'pending')) : 0,
  ])
  return { answers, waiting }
}
