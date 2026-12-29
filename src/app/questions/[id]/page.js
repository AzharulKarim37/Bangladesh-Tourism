import Link from 'next/link'
import { notFound } from 'next/navigation'
import { closeQuestion, deleteQuestion, replyToQuestion } from '../actions'
import ActionButton from '@/components/ActionButton'
import AskForm from '@/components/AskForm'
import MarkRead from '@/components/MarkRead'
import { PlanRequest, QuestionStatus, QuestionThread, QuestionTitle } from '@/components/Questions'
import { planFields } from '@/lib/ask-options'
import { getQuestion } from '@/lib/questions'
import { getChosenStart } from '@/lib/start-choice'
import { defaultTrip } from '@/lib/trip-options'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'My question' }

export default async function QuestionPage({ params, searchParams }) {
  const { id } = await params
  const user = await requireUser(`/questions/${encodeURIComponent(id)}`)
  const [{ sent }, question] = await Promise.all([searchParams, getQuestion(id)])
  if (question?.user_id !== user.id) notFound() // Admins answer on their own page.

  return (
    <div className="max-w-3xl">
      {question.user_unread && <MarkRead id={question.id} />}
      <Link href="/questions" className="btn btn-soft btn-small"><span aria-hidden="true">←</span> My questions</Link>
      <div className="mb-6 mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 break-words page-title"><QuestionTitle question={question} /></h1>
        <QuestionStatus status={question.status} />
      </div>
      {sent && question.status === 'pending' && (
        <p role="status" className="mb-6 rounded-xl bg-brand-50 p-3 text-brand-900">
          Your question was sent. When we answer, you will see a number beside your name at the top of the website.
        </p>
      )}
      <PlanRequest question={question} />
      <QuestionThread question={question} />

      <section className="card p-5">
        <h2 className="mb-3 text-lg font-bold">{question.status === 'closed' ? 'Ask again' : 'Write more'}</h2>
        <AskForm
          action={replyToQuestion.bind(null, question.id)} idPrefix="reply" planFields={planFields} submitLabel="Send"
          label="Your message" planLabel={question.wants_plan ? 'Change what I asked for in the trip plan' : 'Please make a trip plan for me'}
          values={{
            start_point: question.start_point ?? await getChosenStart(), start_date: question.start_date,
            days: question.days ?? defaultTrip.days, travelers: question.travelers ?? defaultTrip.travelers, budget: question.budget_bdt,
          }}
        />
      </section>
      <div className="mt-6 flex flex-wrap gap-3">
        {question.status === 'answered' && <ActionButton action={closeQuestion.bind(null, question.id)}>My question is solved</ActionButton>}
        <ActionButton danger action={deleteQuestion.bind(null, question.id)} confirm="Delete this question and all its messages?">Delete question</ActionButton>
      </div>
    </div>
  )
}
