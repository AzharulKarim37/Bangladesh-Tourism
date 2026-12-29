import Link from 'next/link'
import { notFound } from 'next/navigation'
import ActionButton from '@/components/ActionButton'
import AdminsOnly from '@/components/AdminsOnly'
import DataForm from '@/components/DataForm'
import { PlanRequest, QuestionStatus, QuestionThread, QuestionTitle } from '@/components/Questions'
import { answerQuestion, closeQuestion, markWorking, startPlan } from '@/app/questions/actions'
import { getQuestion } from '@/lib/questions'
import { getTrips } from '@/lib/trips'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Answer a question' }

export default async function AdminQuestionPage({ params, searchParams }) {
  const { id } = await params
  const user = await requireUser(`/admin/questions/${encodeURIComponent(id)}`)
  if (user.role !== 'admin') return <AdminsOnly />
  const [{ trip: chosen }, question, trips] = await Promise.all([searchParams, getQuestion(id), getTrips()])
  if (!question) notFound()

  // An empty trip has no budget or map, so it cannot be attached.
  const usable = trips.filter((trip) => trip.placeCount > 0)
  const fields = [
    { name: 'body', label: `Your answer to ${question.customer.name}`, type: 'textarea', rows: 6, maxLength: 2000 },
    {
      name: 'trip', label: 'Attach a trip plan (optional)', type: 'select', wide: true,
      options: usable.map((trip) => [trip.id, `${trip.title} (${trip.days} days)`]),
      hint: 'One of your own trips. The user gets a copy with its map and budget, so later changes need a new answer.',
    },
  ]

  return (
    <div className="max-w-3xl">
      <Link href="/admin/questions" className="btn btn-soft btn-small"><span aria-hidden="true">←</span> Questions</Link>
      <div className="mb-1 mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 break-words page-title"><QuestionTitle question={question} /></h1>
        <QuestionStatus status={question.status} admin />
      </div>
      <p className="mb-6 text-brand-900/75">Asked by {question.customer.name}</p>
      <PlanRequest question={question} />
      <QuestionThread question={question} admin />

      <section className="panel mb-6 p-5">
        <h2 className="text-lg font-bold">Make a trip plan</h2>
        <p className="mb-3 mt-1">
          This opens a new trip in your trip planner, filled in with {question.wants_plan ? 'what the user asked for' : 'this place'}. Add places, a
          schedule and your own prices, then come back here to attach it.
        </p>
        <ActionButton action={startPlan.bind(null, question.id)}>Make a plan for {question.customer.name}</ActionButton>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 text-lg font-bold">Answer</h2>
        <DataForm
          action={answerQuestion.bind(null, question.id)} fields={fields} idPrefix="answer" submitLabel="Send answer"
          values={{ trip: usable.some((trip) => String(trip.id) === chosen) ? chosen : '' }}
        />
      </section>
      <div className="mt-6 flex flex-wrap gap-3">
        {question.status === 'pending' && <ActionButton action={markWorking.bind(null, question.id)}>I am working on it</ActionButton>}
        {question.status !== 'closed' && <ActionButton action={closeQuestion.bind(null, question.id)} confirm="Close this question?">Close question</ActionButton>}
      </div>
    </div>
  )
}
