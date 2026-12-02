/**
 * The job that answers a data request (MDR-003, spec 15.17): the file is
 * assembled from records with no manual editing, a reviewer sees an inventory
 * rather than the whole file, and a slow request is reported as running.
 *
 * Invariants:
 * - Assembly is a pure function of the records, so running it twice for the
 *   same request produces the same inventory (rules 1 and 6).
 * - The reviewer is never the requester (rule 7).
 * - A withheld row is recorded with its reason, and the member is told only
 *   that some items were withheld (rule 3).
 * - A request that cannot finish inside its stated limit is reported as still
 *   running rather than failed (rule 4).
 * - A delivered file expires on a stated schedule (rule 5).
 */

import type { MemberRecordKind, MemberRecordRow } from './member-request'

/** One line of the reviewer's inventory: a record kind and how many rows. */
export interface InventoryLine {
  readonly kind: MemberRecordKind
  readonly count: number
}

/** A row the reviewer withheld, with the reason they gave. */
export interface WithheldItem {
  readonly rowId: string
  readonly reason: string
}

/** Whether a person may review this request. */
export type ReviewPermission =
  { readonly allowed: true } | { readonly allowed: false; readonly reason: 'reviewer-is-requester' }

/** State of the job at one instant. */
export type JobState = 'running' | 'complete' | 'running-past-limit'

/**
 * Rules 1 and 6: the inventory of the answer. Sorted by kind so two runs over
 * the same rows are identical, and no row content travels into it (rule 2).
 *
 * @param rows the rows the answer will carry
 */
export function assembleInventory(rows: readonly MemberRecordRow[]): readonly InventoryLine[] {
  const counts = new Map<MemberRecordKind, number>()
  for (const row of rows) {
    counts.set(row.kind, (counts.get(row.kind) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([kind, count]) => ({ kind, count }))
    .sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0))
}

/**
 * Rule 7: the reviewer and the requester are different people.
 *
 * @param reviewerId the person reviewing the file
 * @param requesterId the member the file is about
 */
export function reviewPermission(reviewerId: string, requesterId: string): ReviewPermission {
  if (reviewerId === requesterId) return { allowed: false, reason: 'reviewer-is-requester' }
  return { allowed: true }
}

/**
 * Rule 3: withhold a row with a stated reason. An empty reason is refused by
 * returning the list unchanged, because a withholding without a reason is the
 * silent edit this rule exists to stop.
 *
 * @param withheld what is already withheld
 * @param rowId the row being withheld
 * @param reason why, in the reviewer's words
 */
export function withhold(
  withheld: readonly WithheldItem[],
  rowId: string,
  reason: string,
): readonly WithheldItem[] {
  if (reason.trim() === '') return withheld
  return [...withheld.filter((item) => item.rowId !== rowId), { rowId, reason }]
}

/**
 * Rule 3: what the member is told. No count of what was withheld and no
 * description of it, because either can identify another person.
 *
 * @param withheld the rows the reviewer withheld
 */
export function memberWithheldNotice(withheld: readonly WithheldItem[]): string | null {
  if (withheld.length === 0) return null
  return 'some items were withheld'
}

/**
 * Rule 4: a request past its stated limit is reported as still running, never
 * as failed.
 *
 * @param completed whether the job finished
 * @param elapsedMs how long it has run
 * @param limitMs the stated time limit
 */
export function jobState(completed: boolean, elapsedMs: number, limitMs: number): JobState {
  if (completed) return 'complete'
  if (elapsedMs > limitMs) return 'running-past-limit'
  return 'running'
}

/**
 * Rule 5: when a delivered file expires, as an ISO date.
 *
 * @param deliveredAt ISO date the member received the file
 * @param retentionDays the stated schedule, in days
 */
export function deliveryExpiry(deliveredAt: string, retentionDays: number): string {
  const start = Date.parse(`${deliveredAt}T00:00:00Z`)
  const expiry = new Date(start + retentionDays * 24 * 60 * 60 * 1000)
  return expiry.toISOString().slice(0, 10)
}
