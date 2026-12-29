import Link from 'next/link'
import ActionButton from '../ActionButton'
import DataForm from '../DataForm'
import { addExtra, checkPayment, hotelDesk, recordPayment, recordRefund, removeExtra, saveRoomNumbers } from '@/app/admin/bookings/actions'
import { formatDay, taka } from '@/lib/format'
import { amountOf, amountReceived, canChange, isPaid, partNames, paymentMethods, paymentOf, payStage, refundOf } from '@/lib/payments'

const paymentFields = [
  { name: 'method', label: 'Paid with', type: 'select', options: Object.entries(paymentMethods) },
  { name: 'reference', label: 'Transaction ID (optional)', maxLength: 40, autoComplete: 'off' },
]
const extraFields = [
  { name: 'name', label: 'What for', placeholder: 'Dinner, laundry, extra bed…', maxLength: 100 },
  { name: 'amount_bdt', label: 'Amount (৳)', inputMode: 'numeric' },
]
const numberFields = [{ name: 'room_numbers', label: 'Room number', placeholder: '204, 205', maxLength: 100 }]
const refundFields = [
  { name: 'amount', label: 'Returned (৳)', inputMode: 'numeric', hint: 'Enter 0 if nothing is due' },
  { name: 'note', label: 'How (optional)', placeholder: 'bKash, transaction ID', maxLength: 100 },
]
const summary = 'cursor-pointer text-sm font-medium'

function Half({ booking, part }) {
  const payment = paymentOf(booking, part)
  const amount = taka(amountOf(booking, part))
  const missing = !payment || payment.status === 'refused'
  const open = (booking.status === 'confirmed' || (payStage(booking) && part === 'advance')) && !booking.no_show_at
  return (
    <li className="rounded-xl bg-brand-50 p-3">
      <p className="text-sm">{partNames[part]}</p>
      <p><strong>{amount}</strong> <span className={payment?.status === 'received' ? 'font-medium text-green-800 dark:text-green-300' : ''}>{missing ? 'not paid' : payment.status === 'received' ? `received, ${paymentMethods[payment.method]}` : 'to check'}</span></p>
      {payment?.reference && !missing && <p className="break-words text-sm">{payment.status === 'sent' && `${paymentMethods[payment.method]}, `}ID <strong className="select-all">{payment.reference}</strong></p>}
      {payment?.status === 'sent' && (
        <div className="mt-2 flex flex-wrap gap-2">
          <ActionButton action={checkPayment.bind(null, payment.id, true)} confirm={`Did ${amount} arrive in the hotel’s account?`}>Received</ActionButton>
          <ActionButton danger action={checkPayment.bind(null, payment.id, false)} confirm="Tell the guest that this payment was not found?">Not found</ActionButton>
        </div>
      )}
      {missing && open && (part === 'advance' || (booking.checked_in_at && isPaid(booking, 'advance'))) && (
        <details className="mt-2">
          <summary className={summary}>Record a payment</summary>
          <div className="mt-3"><DataForm action={recordPayment.bind(null, booking.id, part)} fields={paymentFields} values={{ method: 'cash' }} idPrefix={`paid-${booking.id}-${part}`} submitLabel={`${amount} received`} /></div>
        </details>
      )}
    </li>
  )
}

function Refund({ booking }) {
  const paid = amountReceived(booking)
  if (booking.refunded_at) return <p className="mt-3 text-sm">Returned to the guest: <strong>{taka(booking.refund_bdt)}</strong>{booking.refund_note && `, ${booking.refund_note}`}</p>
  if (!paid) return null
  const percent = booking.refund_percent ?? null
  if (percent === 0) return <p className="mt-3 text-sm">The guest paid {taka(paid)}. By the rule of the hotel, nothing is returned.</p>
  return (
    <div className="mt-3 rounded-xl bg-amber-100 p-3 text-amber-900">
      <p>This guest paid {taka(paid)}. {percent === null ? 'Decide with the hotel how much to return.' : `Return ${taka(refundOf(paid, percent))} (${percent}%).`}</p>
      {booking.refund_percent !== undefined && (
        <details className="mt-2">
          <summary className={summary}>Record the refund</summary>
          <div className="mt-3"><DataForm action={recordRefund.bind(null, booking.id)} fields={refundFields} values={{ amount: percent === null ? '' : refundOf(paid, percent) }} idPrefix={`refund-${booking.id}`} submitLabel="Money returned" /></div>
        </details>
      )}
    </div>
  )
}

// Payments, check-in, check-out and everything else at the desk, for a room booking.
export default function BookingDesk({ booking, today }) {
  if (!booking.payments || !booking.room_id) return null
  const { checked_in_at: arrived, checked_out_at: left, no_show_at: missed, extras } = booking
  const slip = <Link href={`/bookings/${booking.id}/slip`} className="btn btn-secondary btn-small">Slip</Link>
  if (payStage(booking)) {
    return (
      <>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2"><Half booking={booking} part="advance" /></ul>
        <p className="mt-2 text-sm">{payStage(booking) === 'checking' ? 'The room is booked when you click Received.' : 'The room is only held for a short time. It is booked when the first half is paid.'}</p>
      </>
    )
  }
  if (booking.status !== 'confirmed') {
    if (!['rejected', 'cancelled'].includes(booking.status)) return null
    const sent = ['advance', 'rest'].filter((part) => paymentOf(booking, part)?.status === 'sent')
    return (
      <>
        {booking.cancel_reason && <p className="mt-2 break-words text-sm">Reason: {booking.cancel_reason}</p>}
        {sent.length > 0 && <ul className="mt-3 grid gap-2 sm:grid-cols-2">{sent.map((part) => <Half key={part} booking={booking} part={part} />)}</ul>}
        <Refund booking={booking} />
      </>
    )
  }
  if (missed) {
    return (
      <>
        <Refund booking={booking} />
        <div className="mt-3 flex flex-wrap items-center gap-2"><p className="font-medium">Did not arrive</p>{!booking.refunded_at && <ActionButton action={hotelDesk.bind(null, booking.id, 'undo')}>Undo</ActionButton>}</div>
      </>
    )
  }
  const billOpen = !left && !['sent', 'received'].includes(paymentOf(booking, 'rest')?.status)
  const why = arrived
    ? !isPaid(booking, 'rest') && 'Check-out opens when the second half is received.'
    : today < booking.check_in ? `Check-in opens on ${formatDay(booking.check_in)}.`
      : today >= booking.check_out ? 'The days of this booking are over.'
        : !isPaid(booking, 'advance') && 'Check-in opens when the first half is received.'
  return (
    <div className="mt-3">
      <ul className="grid gap-2 sm:grid-cols-2"><Half booking={booking} part="advance" /><Half booking={booking} part="rest" /></ul>
      {extras?.length > 0 && (
        <ul className="mt-2 divide-y divide-brand-100 rounded-xl border border-brand-100 text-sm">
          {extras.map((extra) => (
            <li key={extra.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <span className="min-w-0 break-words">{extra.name}: <strong>{taka(extra.amount_bdt)}</strong></span>
              {billOpen && <ActionButton danger action={removeExtra.bind(null, extra.id)} label={`Remove ${extra.name}`}>Remove</ActionButton>}
            </li>
          ))}
        </ul>
      )}
      {booking.room_numbers && <p className="mt-2 text-sm">Room number: <strong>{booking.room_numbers}</strong></p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {left ? <p className="font-medium">Checked out</p> : why ? <p className="text-sm">{why}</p> : (
          <ActionButton primary action={hotelDesk.bind(null, booking.id, arrived ? 'out' : 'in')} confirm={arrived ? `Check out ${booking.guest_name}? This cannot be undone.` : undefined}>{arrived ? 'Check out' : 'Check in'}</ActionButton>
        )}
        {arrived && billOpen && <ActionButton action={hotelDesk.bind(null, booking.id, 'undo')} confirm="Undo the check-in?">Undo check-in</ActionButton>}
        {extras && !arrived && today > booking.check_in && <ActionButton danger action={hotelDesk.bind(null, booking.id, 'no_show')} confirm={`Mark ${booking.guest_name} as not arrived? The room becomes free.`}>Did not arrive</ActionButton>}
        {extras && !canChange(booking, today, true) && <Link href={`/bookings/${booking.id}/change`} className="btn btn-secondary btn-small">{arrived ? 'Stay longer or shorter' : 'Change days'}</Link>}
        {extras && slip}
      </div>
      {extras && !left && (
        <div className="mt-3 space-y-2">
          <details><summary className={summary}>Room number</summary><div className="mt-2"><DataForm action={saveRoomNumbers.bind(null, booking.id)} fields={numberFields} values={booking} idPrefix={`numbers-${booking.id}`} /></div></details>
          {billOpen && <details><summary className={summary}>Add an extra charge</summary><div className="mt-2"><DataForm action={addExtra.bind(null, booking.id)} fields={extraFields} idPrefix={`extra-${booking.id}`} submitLabel="Add to the bill" /></div></details>}
        </div>
      )}
    </div>
  )
}
