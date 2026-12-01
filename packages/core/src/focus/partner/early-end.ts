/**
 * When one person ends early (spec 08 file 36, AMB-3403). One line, no reason,
 * and the other session carries on untouched.
 */

/** Rule 1: one line, no reason. */
export function earlyEndNotice(): { text: string; reason: null } {
  return { text: 'The pairing ended.', reason: null }
}

/** Rule 2: the remaining session is unchanged. */
export function remainingSession(): { continues: true; breaksKept: true; recordKept: true } {
  return { continues: true, breaksKept: true, recordKept: true }
}

/** Rule 3: copy that blames the person who ended. */
export const PROHIBITED_EARLY_END_COPY = [
  'gave up',
  'stopped early',
  'quit',
  'left you',
  'did not finish',
] as const

export function earlyEndCopyViolations(text: string): string[] {
  const lower = text.toLowerCase()
  return PROHIBITED_EARLY_END_COPY.filter((phrase) => lower.includes(phrase))
}

/** Rule 4: no duration of the other person's session is shown to anyone. */
export function otherPersonDuration(): null {
  return null
}

/** Rule 5: no shared record, and each own record is unaffected. */
export function sharedRecord(): null {
  return null
}

/** Rule 6: the app never offers to explain why. */
export function asksWhy(): false {
  return false
}

/** Rule 7: nothing outside the pairing panel mentions an early end. */
export function mentionedOutsidePanel(): false {
  return false
}
