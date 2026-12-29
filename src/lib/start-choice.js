import 'server-only'
import { cookies } from 'next/headers'
import { START_COOKIE, isStart } from './starts'

// The town from the page address, or the one the visitor chose earlier, or null.
export async function getChosenStart(fromAddress) {
  if (isStart(fromAddress)) return fromAddress
  const remembered = (await cookies()).get(START_COOKIE)?.value
  return isStart(remembered) ? remembered : null
}
