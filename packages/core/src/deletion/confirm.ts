/**
 * Telling the person the deletion happened (spec 22.17, REL-1907).
 *
 * The confirmation carries the date and the counts by record group and nothing personal (rules 1
 * and 2). It states plainly what was kept and why, from the same registry the run used, so nobody is
 * told everything is gone while certificates and replaced-identifier rows remain (rule 7). A failed
 * account gets a different message saying the account is intact and when it will be retried
 * (rule 6), and neither message carries re-engagement copy (rule 5).
 *
 * Sending is not this module's job: the local install has no outbound mail transport, so the record
 * is what the request screen downloads (rule 3) and what the support path reads (rule 4). The copy
 * itself is here, in both locales, so a later sender cannot invent its own wording.
 */

import type { DeletionPlan, RegistryEntry } from './registry'

export interface ConfirmationInput {
  /**
   * The address the account had before the run; the only identifier the message may carry, and it
   * is the envelope's, never the body's (rule 2).
   */
  readonly accountAddress?: string
  readonly completedAt: string
  readonly plan: DeletionPlan
  readonly counts: Readonly<Record<string, number>>
  readonly registry: readonly RegistryEntry[]
}

export interface Confirmation {
  readonly subject: string
  readonly body: string
  /** Rule 7: the kept groups, each with the registry's reason. */
  readonly kept: readonly string[]
  /** Rule 1: the groups that were removed, with counts. */
  readonly removed: readonly string[]
}

function line(table: string, count: number): string {
  return `${table}: ${count}`
}

/**
 * Rule 5: the words that make a deletion confirmation a marketing message. A copy test asserts
 * none of them appears, so the list is the definition the test uses rather than a second opinion.
 */
export const REENGAGEMENT_TERMS = [
  'come back',
  'we miss you',
  'we will miss you',
  'return to',
  'special offer',
  'discount',
  'reactivate',
  'win you back',
  'unsubscribe from our',
] as const

/** Rule 5: true when the copy tries to bring the person back. */
export function hasReengagement(body: string): boolean {
  const lower = body.toLowerCase()
  return REENGAGEMENT_TERMS.some((term) => lower.includes(term))
}

/**
 * Rule 1, 2 and 7: the message a completed run leaves. Counts are the run's, the kept list is the
 * registry's, and the body names no row, no note and no card.
 */
export function deletionConfirmation(input: ConfirmationInput): Confirmation {
  const kept = input.plan.keeps
    .filter((entry) => entry.count > 0)
    .map((entry) => `${entry.table}: ${entry.count}. ${entry.reason}`)
  const removed = input.plan.deletes
    .filter((entry) => entry.count > 0)
    .map((entry) => line(entry.table, entry.count))
  const anonymised = input.plan.anonymises
    .filter((entry) => entry.count > 0)
    .map((entry) => `${entry.table}: ${entry.count} kept with your identifier replaced.`)

  const body = [
    `Your account data was deleted on ${input.completedAt}.`,
    removed.length > 0 ? `Removed: ${removed.join('; ')}.` : 'Nothing was left to remove.',
    anonymised.length > 0 ? `Kept, unattributed: ${anonymised.join('; ')}.` : '',
    kept.length > 0
      ? `Kept, because these are records issued to you or totals with no account attached:\n- ${kept.join('\n- ')}`
      : 'Nothing was kept.',
    'A backup taken before this deletion is not edited; it expires on its own window.',
  ]
    .filter((part) => part !== '')
    .join('\n')

  return {
    subject: 'Your account deletion finished',
    body,
    kept,
    removed,
  }
}

export interface FailureInput {
  readonly accountAddress?: string
  readonly failedAt: string
  readonly retryAt: string
  readonly reason: string
}

/** Rule 6: a failed account is intact, and the message says so with the retry date. */
export function failedConfirmation(input: FailureInput): { subject: string; body: string } {
  return {
    subject: 'Your account deletion is still scheduled',
    body: [
      `The deletion did not finish on ${input.failedAt}, so nothing was deleted and your account is intact.`,
      `It will be tried again on ${input.retryAt}.`,
      `What stopped it: ${input.reason}. If it fails again after the last attempt, a person picks it up and you are told.`,
    ].join('\n'),
  }
}

/** Rule 7: the kept list in the message is the registry's kept list, not a shorter one. */
export function keptListMatchesRegistry(confirmation: Confirmation, plan: DeletionPlan): boolean {
  const expected = plan.keeps.filter((entry) => entry.count > 0).length
  return confirmation.kept.length === expected
}

/** Rule 3: the download the request screen offers before the run states the scheduled date. */
export function scheduledRecordLine(scheduledFor: string, plan: DeletionPlan): string {
  const total = plan.deletes.reduce((sum, entry) => sum + entry.count, 0)
  return `Scheduled for ${scheduledFor}: ${total} records will be removed.`
}
