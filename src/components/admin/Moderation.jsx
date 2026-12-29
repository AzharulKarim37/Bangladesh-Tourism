import Link from 'next/link'
import SubmitButton from '../SubmitButton'

const moderationTabs = { pending: 'To approve', approved: 'Approved', rejected: 'Rejected' }

export const readStatus = ({ status }, tabs = moderationTabs) => (Object.hasOwn(tabs, status) ? status : 'pending')

export function StatusTabs({ path, status, tabs = moderationTabs }) {
  return (
    <nav aria-label="Status" className="mb-6 flex flex-wrap gap-2">
      {Object.entries(tabs).map(([value, label]) => (
        <Link
          key={value}
          href={`${path}?status=${value}`}
          aria-current={value === status ? 'page' : undefined}
          className="btn btn-soft btn-small aria-[current=page]:border-brand-800 aria-[current=page]:bg-brand-800 aria-[current=page]:text-surface"
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}

function ModerateButton({ action, id, status, variant, children }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton variant={variant}>{children}</SubmitButton>
    </form>
  )
}

export function ModerationButtons({ action, id, status }) {
  return (
    <div className="mt-3 flex gap-3">
      {status !== 'approved' && <ModerateButton action={action} id={id} status="approved">Approve</ModerateButton>}
      {status !== 'rejected' && <ModerateButton action={action} id={id} status="rejected" variant="secondary">Reject</ModerateButton>}
    </div>
  )
}
