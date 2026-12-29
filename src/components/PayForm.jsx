'use client'

import { useState } from 'react'
import DataForm from './DataForm'
import Icon from './Icon'
import { payBooking } from '@/app/bookings/actions'
import { taka } from '@/lib/format'
import { methodColors, paymentMethods } from '@/lib/payments'

const fields = [{ name: 'reference', label: 'Transaction ID', placeholder: 'For example 9KD7A2BX1C', maxLength: 40, autoComplete: 'off', wide: true }]

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  const copy = () => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})
  return <button type="button" onClick={copy} className="btn btn-secondary btn-small">{copied ? 'Copied' : 'Copy number'}</button>
}

// The guest chooses how to pay, sends the money, and enters the transaction ID. accounts: of the hotel.
export default function PayForm({ bookingId, part, amount, accounts }) {
  const [method, setMethod] = useState(accounts[0].method)
  const chosen = accounts.find((account) => account.method === method) ?? accounts[0]
  return (
    <>
      <h3 className="mb-2 font-semibold">1. Choose how you pay</h3>
      <div role="group" aria-label="Payment method" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {accounts.map((account) => {
          const active = account.method === chosen.method
          return (
            <button key={account.id} type="button" aria-pressed={active} onClick={() => setMethod(account.method)} className={`flex min-h-14 cursor-pointer items-center gap-2 rounded-2xl border-2 px-3 text-left font-semibold ${active ? 'border-brand-700 bg-brand-50' : 'border-brand-100 hover:border-brand-200'}`}>
              <span aria-hidden="true" className="size-4 shrink-0 rounded-full" style={{ background: methodColors[account.method] }} />
              <span className="min-w-0">{paymentMethods[account.method]}</span>
              {active && <Icon name="check" className="ml-auto size-4 shrink-0" />}
            </button>
          )
        })}
      </div>
      <h3 className="mb-2 mt-6 font-semibold">2. Send exactly {taka(amount)}</h3>
      <div className="rounded-2xl border border-brand-200 p-4">
        <p className="text-sm">{paymentMethods[chosen.method]} account of the hotel</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <strong className="min-w-0 select-all whitespace-pre-line break-words text-xl">{chosen.account}</strong>
          <CopyButton key={chosen.id} text={chosen.account} />
        </div>
        {chosen.holder && <p className="text-sm">Name: {chosen.holder}</p>}
      </div>
      <h3 className="mb-2 mt-6 font-semibold">3. Enter the transaction ID</h3>
      <p className="mb-3 text-sm">You find it in your {chosen.method === 'bank' ? 'bank receipt' : `${paymentMethods[chosen.method]} app or SMS`}. We never ask for your PIN or password.</p>
      <DataForm action={payBooking.bind(null, bookingId, part, chosen.method)} fields={fields} idPrefix="pay" submitLabel="I have paid" />
    </>
  )
}
