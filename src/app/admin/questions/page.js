import { StatusTabs, readStatus } from '@/components/admin/Moderation'
import AdminsOnly from '@/components/AdminsOnly'
import { QuestionList } from '@/components/Questions'
import { adminStatuses } from '@/lib/question-status'
import { getQuestions } from '@/lib/questions'
import { requireUser } from '@/lib/user'

export const metadata = { title: 'Questions from users' }

export default async function AdminQuestionsPage({ searchParams }) {
  const user = await requireUser('/admin/questions')
  if (user.role !== 'admin') return <AdminsOnly />

  const status = readStatus(await searchParams, adminStatuses)
  const questions = await getQuestions({ status })

  return (
    <div className="max-w-3xl">
      <h1 className="mb-4 page-title">Questions</h1>
      <StatusTabs path="/admin/questions" status={status} tabs={adminStatuses} />
      {questions === null && <p>Run supabase/24_questions.sql in Supabase first.</p>}
      {questions?.length === 0 && <p>No questions here.</p>}
      {questions?.length > 0 && <QuestionList questions={questions} path="/admin/questions" admin />}
    </div>
  )
}
