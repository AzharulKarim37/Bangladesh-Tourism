import DataForm from './DataForm'
import { cancelRoom } from '@/app/bookings/actions'
import { taka } from '@/lib/format'
import { amountReceived, cancelRule, refundPercent, refundOf } from '@/lib/payments'

const reasons = ['My plans changed', 'I found another place', 'The price is too high', 'I booked by mistake', 'Bad weather or safety', 'Another reason']
const fields = [{ name: 'reason', label: 'Why do you cancel? (optional)', type: 'select', options: reasons.map((text) => [text, text]), wide: true }]

// Shows what the guest gets back before they cancel.
export default function CancelBooking({ booking, today }) {
  const paid = amountReceived(booking)
  const percent = refundPercent(booking, today)
  return (
    <details className="mt-4 border-t border-brand-100 pt-4">
      <summary className="cursor-pointer font-medium text-red-800">Cancel this booking</summary>
      <div className="mt-3 space-y-3">
        <p className="text-sm">{cancelRule(booking)}</p>
        {paid > 0 && <p className="font-medium">{percent === null ? `You paid ${taka(paid)}. The hotel decides how much you get back.` : `You get back ${taka(refundOf(paid, percent))} of the ${taka(paid)} you paid.`}</p>}
        <DataForm action={cancelRoom.bind(null, booking.id)} fields={fields} idPrefix="cancel" submitLabel="Yes, cancel my booking" />
      </div>
    </details>
  )
}
