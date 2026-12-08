/**
 * What a pairing never claims (spec 08 file 36, AMB-3405). No accountability
 * promise, no shared goal, no history of the other person.
 */

/** Rule 1: copy that promises accountability or a better finish. */
export const PROHIBITED_PAIRING_COPY = [
  'keeps you accountable',
  'stay on task',
  'more likely to finish',
  'hold each other',
  'accountability partner',
] as const

export function pairingCopyViolations(text: string): string[] {
  const lower = text.toLowerCase()
  return PROHIBITED_PAIRING_COPY.filter((phrase) => lower.includes(phrase))
}

/**
 * Rule 1 to rule 3, in the words the card paints: what crosses, and what never exists.
 *
 * This is here rather than in the card because the promise is the rule: a surface that wrote its own
 * sentence could promise accountability without meaning to, and `pairingCopyViolations` above is what
 * the catalog line is checked against. The card reads this line through its catalog key, and a test
 * pins the two together, so the sentence a person reads is the sentence the rule states.
 */
export function pairingScopeNotice(): string {
  return 'Only whether you are running, whether you ended, and when you planned to stop cross between you. No shared goal, no streak, no history of the other person.'
}

/** Rule 2: no shared goals, no joint streak, no weekly summary. */
export function sharedGoal(): null {
  return null
}

export function jointStreak(): null {
  return null
}

export function weeklySummarySent(): false {
  return false
}

/** Rule 3: neither person sees the other's history. */
export function otherHistoryVisible(): false {
  return false
}

/** Rule 4: no reminder about the other person's session. */
export function reminderAboutOther(): false {
  return false
}

/** Rule 5: no comparison of the two session lengths anywhere. */
export function comparesLengths(): false {
  return false
}

/** Rule 7: no history endpoint on the pairing service. */
export function historyEndpoint(): false {
  return false
}
