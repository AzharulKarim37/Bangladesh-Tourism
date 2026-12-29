import Link from 'next/link'
import AskForm from './AskForm'
import Icon from './Icon'
import { askQuestion } from '@/app/questions/actions'
import { planFields } from '@/lib/ask-options'
import { defaultTrip } from '@/lib/trip-options'

// A short invitation near the top of the page.
export function AskBanner({ place }) {
  return (
    <aside aria-label="Ask our team" className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-3xl bg-sun-400 p-5 text-ink sm:p-6">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-ink text-sun-400"><Icon name="question" className="size-8" /></span>
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-xl font-bold leading-tight">Questions about {place.name}?</p>
        <p className="mt-1">Our team answers you, and can plan the whole trip with a budget.</p>
      </div>
      <a href="#ask" className="btn min-h-12 bg-ink px-6 text-white hover:opacity-90">Ask us</a>
    </aside>
  )
}

const promises = [['question', 'Ask anything about your trip'], ['flag', 'Get a day-by-day plan'], ['money', 'Know the budget before you go']]

// Lets a user ask our team about this place. The answer appears on their own questions page.
export default function AskUs({ place, user, start }) {
  return (
    <section id="ask" className="mt-12 scroll-mt-20 rounded-3xl bg-brand-800 p-5 text-surface sm:p-8">
      <h2 className="text-3xl font-bold text-surface sm:text-4xl">Ask us about {place.name}</h2>
      <ul className="mb-6 mt-4 flex flex-wrap gap-x-6 gap-y-2 font-medium">
        {promises.map(([icon, text]) => <li key={text} className="flex items-center gap-2"><Icon name={icon} />{text}</li>)}
      </ul>
      {user ? (
        <div className="rounded-2xl bg-surface p-5 text-brand-950">
          <AskForm
            action={askQuestion.bind(null, place.id)} idPrefix="ask" planFields={planFields} submitLabel="Send question"
            label="Your question" placeholder="Is it safe for children? Which bus is best?" planLabel="Please make a trip plan for me"
            values={{ start_point: start, days: defaultTrip.days, travelers: defaultTrip.travelers }}
          />
          <p className="mt-4 text-sm text-brand-900/75">
            Only you and our admins can see your question. <Link href="/questions" className="btn btn-soft btn-small ml-1">My questions</Link>
          </p>
        </div>
      ) : (
        <Link href={`/login?next=${encodeURIComponent(`/destinations/${place.slug}#ask`)}`} className="btn btn-primary min-h-12 px-6">Log in to ask a question</Link>
      )}
    </section>
  )
}
