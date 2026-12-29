'use client'

import { useFormStatus } from 'react-dom'

const styles = { primary: 'btn-primary', secondary: 'btn-secondary' }

export default function SubmitButton({ variant = 'primary', children, ...props }) {
  const { pending } = useFormStatus()
  return (
    <button {...props} disabled={pending} className={`btn ${styles[variant]}`}>
      {children}
    </button>
  )
}
