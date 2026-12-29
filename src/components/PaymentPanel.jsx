import PayForm from './PayForm'
import { taka } from '@/lib/format'
import { amountOf, partNames, paymentMethods, paymentOf, payStage } from '@/lib/payments'

// What a guest has paid, and what comes next. accounts: where the hotel receives money.
export default function PaymentPanel({ booking, accounts }) {
  const halves = ['advance', 'rest'].map((part) => ({ part, payment: paymentOf(booking, part) }))
  const words = { sent: 'We are checking it', received: 'Received', refused: 'Not found' }
  const due = halves.find(({ payment }) => payment?.status !== 'received')
  const stage = payStage(booking)
  const open = (booking.status === 'confirmed' || stage) && !booking.no_show_at && due && due.payment?.status !== 'sent' && (due.part === 'advance' || booking.checked_in_at)
  return (
    <section id="payment" className="card p-5">
      <h2 className="mb-3 text-xl font-bold">Payment</h2>
      <ul className="mb-5 grid gap-3 sm:grid-cols-2">
        {halves.map(({ part, payment }) => (
          <li key={part} className="rounded-2xl bg-brand-50 p-4">
            <span className="text-sm">{partNames[part]}</span>
            <strong className="block text-2xl">{taka(amountOf(booking, part))}</strong>
            <span className={`text-sm font-medium ${payment?.status === 'received' ? 'text-green-800 dark:text-green-300' : ''}`}>
              {payment ? `${words[payment.status]}: ${paymentMethods[payment.method]}${payment.reference ? ` ${payment.reference}` : ''}` : 'Not paid yet'}
            </span>
          </li>
        ))}
      </ul>
      {booking.extras?.length > 0 && (
        <ul className="mb-5 space-y-1 text-sm">
          {booking.extras.map((extra) => <li key={extra.id} className="flex justify-between gap-4"><span className="min-w-0 break-words">Extra: {extra.name}</span><span>{taka(extra.amount_bdt)}</span></li>)}
        </ul>
      )}
      {stage === 'lapsed' && open && accounts.length > 0 && <p className="mb-4">Did you already send the money? Enter its transaction ID here. If your room is still free, you get it.</p>}
      {due?.payment?.status === 'sent' && <p>Thank you. We compare the transaction ID with the hotel’s account, and you see the result here. {stage && 'We keep your room until then, and it is booked as soon as the payment is received.'}</p>}
      {open && due.payment && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-red-800">We could not find your payment with ID {due.payment.reference}. Please check the ID and send it again.</p>}
      {booking.status === 'confirmed' && due?.part === 'rest' && !booking.checked_in_at && <p>Your first half is paid. You pay the second half when you check out.</p>}
      {open && due.part === 'rest' && <p className="mb-4">Pay the second half at the hotel desk when you leave{accounts.length > 0 && ', or send it now'}.</p>}
      {open && (accounts.length > 0
        ? <PayForm bookingId={booking.id} part={due.part} amount={amountOf(booking, due.part)} accounts={accounts} />
        : due.part === 'advance' && <p>We will call you on {booking.contact_phone} to arrange the first half.</p>)}
      {!due && <p className="font-medium">Everything is paid. Thank you.</p>}
    </section>
  )
}
