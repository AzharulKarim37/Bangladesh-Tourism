import Link from 'next/link'
import Icon from './Icon'
import { formatDate, formatDay, taka, takaRange } from '@/lib/format'
import { openPlan } from '@/lib/questions'
import { adminStatuses, userStatuses } from '@/lib/question-status'
import { findStart } from '@/lib/starts'
import { describeTrip } from '@/lib/trip-view'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

const statusColors = {
  pending: 'bg-amber-100 text-amber-900', working: 'bg-brand-50 text-brand-900',
  answered: 'bg-brand-800 text-surface', closed: 'bg-gray-200 text-gray-800',
}

export function QuestionStatus({ status, admin = false }) {
  return (
    <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${statusColors[status]}`}>
      {(admin ? adminStatuses : userStatuses)[status]}
    </span>
  )
}

const placeName = (question) => question.destination?.name ?? 'A place that is no longer listed'

// A list of questions that opens them. path: the page above the question pages.
export function QuestionList({ questions, path, admin = false }) {
  return (
    <ul className="space-y-4">
      {questions.map((question) => (
        <li key={question.id} className="card relative p-5 hover:shadow-lift">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <h2 className="min-w-0 break-words text-lg font-bold">
              <Link href={`${path}/${question.id}`} className="after:absolute after:inset-0">
                {placeName(question)}{admin && ` · ${question.customer.name}`}
              </Link>
            </h2>
            <QuestionStatus status={question.status} admin={admin} />
          </div>
          <p className="mt-2 line-clamp-2 break-words">{question.messages[0]?.body}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-brand-900/75">
            <span>{formatDate(question.updated_at)}</span>
            <span>{plural(question.messages.length, 'message')}</span>
            {question.hasPlan
              ? <span className="font-medium text-brand-900">Trip plan attached</span>
              : question.wants_plan && <span className="font-medium text-brand-900">Asked for a trip plan</span>}
            {!admin && question.user_unread && <span className="rounded-full bg-bloom-600 px-2.5 py-0.5 font-medium text-surface">New answer</span>}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function PlanRequest({ question }) {
  if (!question.wants_plan) return null
  const facts = [
    question.start_point && `From ${findStart(question.start_point).name}`,
    question.days && plural(question.days, 'day'),
    question.travelers && plural(question.travelers, 'traveler'),
    question.start_date && `First day ${formatDay(question.start_date)}`,
    question.budget_bdt && `Budget ${taka(question.budget_bdt)} for everyone`,
  ].filter(Boolean)
  return (
    <div className="mb-6 flex items-start gap-3 rounded-2xl bg-sun-100 p-4">
      <Icon name="flag" className="mt-0.5 size-5 shrink-0" />
      <p><strong>Trip plan requested</strong><br />{facts.join(' · ')}</p>
    </div>
  )
}

// How the estimate compares with the budget the user gave.
function budgetNote([lowest, highest], budget) {
  if (highest <= budget) return `This fits your budget of ${taka(budget)}.`
  if (lowest <= budget) return `This can fit your budget of ${taka(budget)}, if you choose the cheaper options.`
  return `This is at least ${taka(lowest - budget)} more than your budget of ${taka(budget)}.`
}

async function AttachedPlan({ plan, budget: wanted, href }) {
  const trip = await openPlan(plan)
  const { stops, budget } = await describeTrip(trip)
  const steps = trip.entries.length
  return (
    <div className="mt-4 rounded-2xl border border-brand-100 bg-surface p-4 text-brand-950">
      <p className="text-sm font-medium text-bloom-600">Trip plan</p>
      <h3 className="break-words text-lg font-bold">{trip.title}</h3>
      <p className="text-sm text-brand-900/75">{plural(trip.days, 'day')}, {plural(trip.travelers, 'traveler')}, from {trip.start.name}</p>
      <p className="mt-2 break-words">{stops.map((stop) => stop.place.name).join(' → ')}</p>
      {steps > 0 && <p className="mt-1 text-sm text-brand-900/75">{plural(steps, 'step')} planned, day by day</p>}
      {budget && (
        <>
          <p className="mt-3 text-sm text-brand-900/75">{budget.fixed ? 'Budget from our team' : 'Estimated budget'}</p>
          <p className="text-2xl font-bold">{takaRange(budget.total)}</p>
          {wanted && <p className="mt-1 text-sm">{budgetNote(budget.total, wanted)}</p>}
        </>
      )}
      <Link href={href} className="btn btn-primary mt-4">See the whole plan</Link>
    </div>
  )
}

// The conversation. admin: seen from the team's side.
export function QuestionThread({ question, admin = false }) {
  return (
    <ol aria-label="Messages" className="mb-8 space-y-4">
      {question.messages.map(({ id, from_team: fromTeam, body, plan, created_at: sent }) => {
        const mine = fromTeam === admin
        const author = mine ? 'You' : fromTeam ? 'Bangladesh Tourism team' : question.customer.name
        return (
          <li key={id} className={`rounded-2xl p-4 sm:p-5 ${mine ? 'bg-brand-50 sm:ml-12' : 'card sm:mr-12'}`}>
            <p className="mb-1 flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="min-w-0 break-words font-semibold">{fromTeam && admin ? 'Our team' : author}</span>
              <time dateTime={sent} className="text-sm text-brand-900/75">{formatDate(sent)}</time>
            </p>
            <p className="whitespace-pre-line break-words leading-relaxed">{body}</p>
            {plan && <AttachedPlan plan={plan} budget={question.budget_bdt} href={`/questions/${question.id}/plan/${id}`} />}
          </li>
        )
      })}
    </ol>
  )
}

export const QuestionTitle = ({ question }) => (
  question.destination
    ? <>About <Link href={`/destinations/${question.destination.slug}`} className="text-bloom-600 underline underline-offset-4">{question.destination.name}</Link></>
    : placeName(question)
)
