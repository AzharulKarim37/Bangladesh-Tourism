// The two halves of a hotel payment. No database access.
export const paymentMethods = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', bank: 'Bank transfer', cash: 'Cash' }
export const methodColors = { bkash: '#e2136e', nagad: '#f6921e', rocket: '#8c3494', bank: '#1d6fb8' }
export const onlineMethods = Object.entries(paymentMethods).filter(([key]) => key !== 'cash')
export const partNames = { advance: 'First half, before check-in', rest: 'Second half, at check-out' }

// The same rounding as private.payment_amount() in the database.
export const halfOf = (total, part) => (part === 'advance' ? Math.ceil(total / 2) : Math.floor(total / 2))

// The payment of one half that counts: the one sent or received, or else the last refused one.
export function paymentOf({ payments }, part) {
  const own = (payments ?? []).filter((payment) => payment.part === part)
  return own.find(({ status }) => status !== 'refused') ?? own.toSorted((a, b) => b.id - a.id)[0]
}
export const isPaid = (booking, part) => paymentOf(booking, part)?.status === 'received'
export const amountReceived = ({ payments }) => (payments ?? []).filter(({ status }) => status === 'received').reduce((sum, payment) => sum + payment.amount_bdt, 0)

// Where a room booking is before it is booked: 'unpaid' (held for a short time), 'checking' (the guest sent the first half),
// 'lapsed' (not paid in time, the room is free again), or null for every other booking.
export function payStage(booking) {
  if (!booking.room_id || !booking.payments || booking.status !== 'pending' || booking.hold_until === undefined) return null
  if (paymentOf(booking, 'advance')?.status === 'sent') return 'checking'
  return booking.hold_until && Date.parse(booking.hold_until) < Date.now() ? 'lapsed' : 'unpaid'
}

// [name, done] of each step of a room booking.
export const bookingSteps = (booking) => [
  ['Half paid', isPaid(booking, 'advance')],
  ['Booked', booking.status === 'confirmed'],
  ['Checked in', Boolean(booking.checked_in_at)],
  ['Fully paid', isPaid(booking, 'rest')],
  ['Checked out', Boolean(booking.checked_out_at)],
]

export const extrasOf = ({ extras }) => (extras ?? []).reduce((sum, extra) => sum + extra.amount_bdt, 0)
export const billOf = (booking) => booking.total_bdt + extrasOf(booking)

// What one half costs. The second is what remains of the price, with the extra charges. The same as private.payable().
export function amountOf(booking, part) {
  const payment = paymentOf(booking, part)
  if (payment && payment.status !== 'refused') return payment.amount_bdt
  return part === 'advance' ? halfOf(booking.total_bdt, 'advance') : billOf(booking) - amountOf(booking, 'advance')
}

// ---------- Cancelling and changing ----------

const dayBefore = (date, count) => new Date(Date.parse(`${date}T00:00:00Z`) - count * 86400000).toISOString().slice(0, 10)

// How much of a payment comes back when the guest cancels today. Null: the hotel decides.
export function refundPercent({ free_cancel_days: days, late_refund_percent: late, check_in: checkIn }, today) {
  if (days == null) return null
  return today <= dayBefore(checkIn, days) ? 100 : late ?? 0
}
export const refundOf = (paid, percent) => Math.floor((paid * percent) / 100)

// The cancellation rule in words, for a hotel or for a booking.
export function cancelRule({ free_cancel_days: days, late_refund_percent: late }) {
  if (days == null) return 'If you cancel after paying, the hotel decides how much you get back.'
  const after = `${late ? `you get ${late}% of your payment back` : 'you get nothing back'}. If you do not arrive, there is no refund.`
  return days === 0 ? 'You can cancel for free until the day of check-in. If you do not arrive, there is no refund.'
    : `You can cancel for free until ${days} ${days === 1 ? 'day' : 'days'} before check-in. After that, ${after}`
}

// Why a booking cannot be changed, or null.
export function canChange(booking, today, isAdmin = false) {
  const { status, checked_in_at: arrived, checked_out_at: left, no_show_at: missed, check_in: checkIn } = booking
  if (payStage(booking) === 'lapsed') return 'This booking was not paid in time. Please book again.'
  if (!['pending', 'confirmed'].includes(status) || left || missed || (!isAdmin && (arrived || checkIn < today))) return 'This booking can no longer be changed.'
  if (paymentOf(booking, 'advance')?.status === 'sent' || ['sent', 'received'].includes(paymentOf(booking, 'rest')?.status)) return 'This booking cannot be changed while a payment is being checked, or after the last payment.'
  return null
}

// A cancelled, declined or missed booking whose payment may have to be returned.
export const needsRefund = (booking) => !booking.refunded_at && (['cancelled', 'rejected'].includes(booking.status) || Boolean(booking.no_show_at)) && booking.refund_percent !== 0 && amountReceived(booking) > 0
