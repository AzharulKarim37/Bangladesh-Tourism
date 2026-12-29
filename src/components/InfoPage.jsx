import PageHeader from './PageHeader'
import { formatDate } from '@/lib/format'

// A page of plain text. updated: the date of the last change, for the policies.
export default function InfoPage({ title, intro, updated, children }) {
  return (
    <article>
      <PageHeader title={title} intro={intro} />
      <div className="max-w-3xl">
      {updated && <p className="mt-2 text-sm text-brand-900/75">Last changed on {formatDate(updated)}</p>}
      {children}
      </div>
    </article>
  )
}

export function InfoSection({ title, children }) {
  return (
    <section className="mt-8 space-y-3">
      <h2 className="text-2xl font-bold">{title}</h2>
      {children}
    </section>
  )
}

export const InfoList = ({ children }) => <ul className="list-disc space-y-1.5 pl-5">{children}</ul>

// Text that an admin added to the page.
export function ExtraText({ text }) {
  if (!text) return null
  return <InfoSection title="More information"><p className="whitespace-pre-line break-words">{text}</p></InfoSection>
}

// A detail from the admin panel, or a clearly marked blank while it is empty.
export function Detail({ value, name }) {
  return value || <mark className="rounded bg-amber-100 px-1.5 text-amber-900">[Add {name}]</mark>
}

export function EmailLink({ email }) {
  if (!email) return <Detail name="email address" />
  return <a href={`mailto:${email}`} className="break-words font-medium underline">{email}</a>
}
