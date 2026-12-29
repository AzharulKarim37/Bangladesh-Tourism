import Link from 'next/link'
import PageHeader from '@/components/PageHeader'
import { QuestionList } from '@/components/Questions'
import { getQuestions } from '@/lib/questions'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'My questions' }

export default async function QuestionsPage() {
  const user = await requireUser('/questions')
  const questions = await getQuestions({ userId: user.id })

  return (
    <div className="max-w-3xl">
      <PageHeader title="My questions" intro="Your questions to our team, our answers and the trip plans we made for you." />
      {questions === null && <p>Questions are not available yet.</p>}
      {questions?.length === 0 && (
        <p>You have not asked anything yet. Open a destination and choose “Ask us”. <Link href="/" className="btn btn-soft btn-small">Explore destinations</Link></p>
      )}
      {questions?.length > 0 && <QuestionList questions={questions} path="/questions" />}
    </div>
  )
}
