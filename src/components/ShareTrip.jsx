import Link from 'next/link'
import ActionButton from './ActionButton'
import ShareLink from './ShareLink'

// trip.share_token is undefined until supabase/14_share_trips.sql has run. Then only printing is offered.
export default function ShareTrip({ trip, shareAction, stopAction }) {
  const site = process.env.SITE_URL || 'http://localhost:3000'
  return (
    <section className="card mb-8 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Print and share</h2>
        <Link href={`/trips/${trip.id}/print`} className="btn btn-secondary btn-small">Print or save as PDF</Link>
      </div>
      {trip.share_token === null && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 flex-1 basis-60 text-sm text-brand-900/75">
            Only you can see this trip. A private link lets friends see the plan, your notes and the budget, but not change them.
          </p>
          <ActionButton action={shareAction}>Create a private link</ActionButton>
        </div>
      )}
      {trip.share_token && (
        <div className="mt-3">
          <ShareLink url={`${site}/shared/${trip.share_token}`} title={trip.title} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 basis-60 text-sm text-brand-900/75">
              Anyone with this link can see the plan, your notes and the budget. Your name is not shown. Changes you make appear there too.
            </p>
            <ActionButton danger action={stopAction} confirm="Stop sharing? The link will no longer work.">Stop sharing</ActionButton>
          </div>
        </div>
      )}
    </section>
  )
}
