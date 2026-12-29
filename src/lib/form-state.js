import 'server-only'
import { z } from 'zod'

// What a server action returns to its form.
// `stamp` changes on every attempt, so the form is rebuilt with the right values.
export const saved = (notice = 'Saved.') => ({ notice, stamp: Date.now() })

export function failed(formData, { error = 'Please check the form', fields } = {}) {
  const values = Object.fromEntries([...formData].filter(([, value]) => typeof value === 'string'))
  return { error, fields, values, stamp: Date.now() }
}

export const invalid = (formData, zodError) => failed(formData, { fields: z.flattenError(zodError).fieldErrors })

// Rules that the database checks when a type of room is saved.
const ruleErrors = {
  bad_number: 'Use room numbers like 501 or A-12, with at most 10 letters and numbers.',
  number_twice: 'A room number is used twice in this hotel.',
  number_booked: 'A room number you removed still has a booking. Change that booking first.',
}

export function databaseError(error) {
  if (error.code === '23505') return 'This already exists. Please use a different name or details.'
  if (error.code === '23503') return 'This is still in use, so it cannot be deleted.'
  if (ruleErrors[error.message]) return ruleErrors[error.message]
  console.error('Database error:', error)
  return 'This could not be saved. Please try again.'
}
