/**
 * One conditional update, two retry tables (lane L7).
 *
 * Both retries here read a due row, do work that takes time, and only then write the row's next
 * state: `retryDueRuns` awaits `executeRun` between the read and `finishRun`, and `retryDeliveries`
 * awaits the send. A sweep that starts while the previous one is still working reads the same row
 * as due and does the work again, and a restart does the same after a crash. The result is a failed
 * automation replaying its remaining actions twice and a receiver getting the same event twice.
 *
 * The fix is a claim before the work, not a check after it: one `UPDATE` whose `WHERE` carries the
 * same predicate the read used (`status = 'retrying' AND next_attempt_at <= now`), so the database
 * decides the winner and only the caller that changed a row goes on. A second caller's update
 * matches nothing, because the first already moved the row out of the due set.
 *
 * What the claim writes differs per table, and stays in each table's own repository: a run takes a
 * lease on `next_attempt_at` so a crash mid-execution does not lose the retry, while a delivery
 * marker is closed because that path already closes it before sending. Two correct transitions are
 * better than one shared rule that is wrong for one of them.
 */
import { and, eq, lte, type AnyColumn } from 'drizzle-orm'
import type { SQLiteTable } from 'drizzle-orm/sqlite-core'
import type { LearningHubDB } from '../client'

/** The three columns a claim reads. Both retry tables carry them under these names. */
export type RetryClaimTable = SQLiteTable & {
  id: AnyColumn
  status: AnyColumn
  nextAttemptAt: AnyColumn
}

/**
 * Claim one due retry row. Returns true only when this caller moved it, so exactly one caller per
 * due row proceeds. `set` is the transition that takes the row out of the due set for that table.
 */
export function claimDueRetryRow(
  db: LearningHubDB,
  table: RetryClaimTable,
  id: string,
  set: { status: string; nextAttemptAt: number | null },
  now: number,
): boolean {
  const result = db
    .update(table)
    .set(set as never)
    .where(and(eq(table.id, id), eq(table.status, 'retrying'), lte(table.nextAttemptAt, now)))
    .run()
  return (result as { changes?: number }).changes === 1
}
