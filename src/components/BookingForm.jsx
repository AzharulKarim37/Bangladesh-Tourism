'use client'

import { useState } from 'react'
import DataForm from './DataForm'
import { requestTransport } from '@/app/bookings/actions'
import { transportTotal } from '@/lib/booking-rules'
import { taka } from '@/lib/format'

// Shows the total while the user fills in the form.
export default function BookingForm({ optionId, price, fields, values }) {
  const [current, setCurrent] = useState(values)
  const total = transportTotal(price, current.seats)

  return (
    <div onChange={(event) => setCurrent(Object.fromEntries(new FormData(event.target.form)))}>
      <p aria-live="polite" className="mb-4 panel p-4">
        {total === null ? 'Fill in the form to see the total.' : <>Total: <strong className="text-xl">{taka(total)}</strong></>}
      </p>
      <DataForm action={requestTransport.bind(null, optionId)} fields={fields} values={values} idPrefix="booking" submitLabel="Send booking request" />
      <p className="mt-4 text-sm text-brand-900/75">You do not pay now. We check availability and then confirm or decline your request.</p>
    </div>
  )
}
