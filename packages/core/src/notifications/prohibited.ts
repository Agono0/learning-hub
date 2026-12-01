/**
 * Notifications the app will not send (spec 08 file 34, AMB-3204). Named kinds
 * that never exist, and a catalogue test that keeps it that way.
 */

import { NOTICE_KINDS, type NoticeKind } from './catalogue'

/** Rules 1 to 4: the kinds that must never exist. */
export const PROHIBITED_KINDS = [
  'streak',
  'missed-day',
  'habit',
  'goal',
  'comparison',
  'reminder-to-use',
  'digest',
  'summary-email',
  're-engagement',
  'other-person-activity',
  'note',
  'reflection',
  'journal',
] as const

/** Rules 5 and 6: no urgency wording, and the list is shown in one short block. */
export const URGENCY_TERMS = ['hurry', 'only', 'last', 'expires', 'countdown', 'now']

export function catalogueIsClean(kinds: readonly string[]): {
  clean: boolean
  offending: string[]
} {
  const offending = kinds.filter((kind) => (PROHIBITED_KINDS as readonly string[]).includes(kind))
  return { clean: offending.length === 0, offending }
}

/** Rule 7: the shipped catalogue is exactly the four allowed kinds. */
export function catalogueMatchesPolicy(kinds: readonly string[]): boolean {
  return (
    kinds.length === NOTICE_KINDS.length &&
    kinds.every((kind) => (NOTICE_KINDS as readonly string[]).includes(kind))
  )
}

export function prohibitedListText(): string {
  return `The app never sends a notice about a streak, a missed day, a habit, a goal, another person's activity, a note or a reflection, and never asks you to come back.`
}
