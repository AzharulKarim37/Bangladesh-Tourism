import Link from 'next/link'
import { notFound } from 'next/navigation'
import { savePlan } from '../../../actions'
import ActionButton from '@/components/ActionButton'
import PrintButton from '@/components/PrintButton'
import TripPlan from '@/components/TripPlan'
import { getPlan, getQuestion } from '@/lib/questions'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Your trip plan' }

export default async function AttachedPlanPage({ params }) {
  const { id, message } = await params
  const path = `/questions/${encodeURIComponent(id)}/plan/${encodeURIComponent(message)}`
  const user = await requireUser(path)
  const [question, trip] = await Promise.all([getQuestion(id), getPlan(id, message)])
  if (!trip) notFound()
  const own = question.user_id === user.id

  return (
    <>
      <div className="panel mx-auto mb-6 max-w-[42.5rem] p-4 print:hidden">
        <p className="mb-3 font-medium">
          {own ? 'Our team made this plan for you. Save it to My trips to change the places, days or budget.' : `This is the plan ${question.customer.name} received.`}
        </p>
        <div className="flex flex-wrap items-start gap-2">
          <Link href={`${own ? '/questions' : '/admin/questions'}/${question.id}`} className="btn btn-secondary btn-small"><span aria-hidden="true">←</span> Back to the question</Link>
          {own && <ActionButton action={savePlan.bind(null, question.id, Number(message))}>Save to My trips</ActionButton>}
          <PrintButton />
        </div>
      </div>
      <TripPlan trip={trip} roadUrl={`${path}/road`} />
    </>
  )
}
