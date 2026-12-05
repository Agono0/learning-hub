/**
 * The limit-warning ledger (WS-2, migration 663). Stores what the owner was last told per limit and
 * whether they dismissed it; `core/admin/limit-warnings.ts` decides, this file only remembers.
 */
import { and, eq } from 'drizzle-orm'
import type { LimitState, WarningLedgerEntry } from '@learning-hub/core/admin/limit-warnings'
import { getDb, type LearningHubDB } from '../client'
import { limitWarningLedger } from '../schema'

type Opts = { db?: LearningHubDB }

export function readLedger(workspaceId: string, opts: Opts = {}): Map<string, WarningLedgerEntry> {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(limitWarningLedger)
    .where(eq(limitWarningLedger.workspaceId, workspaceId))
    .all()
  return new Map(
    rows.map((r) => [
      r.limitKey,
      {
        limitKey: r.limitKey,
        lastNotifiedState: r.lastNotifiedState as LimitState,
        dismissedForApproach: r.dismissedForApproach,
      },
    ]),
  )
}

export function writeLedgerEntry(
  workspaceId: string,
  entry: WarningLedgerEntry,
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  const values = {
    workspaceId,
    limitKey: entry.limitKey,
    lastNotifiedState: entry.lastNotifiedState,
    dismissedForApproach: entry.dismissedForApproach,
  }
  db.insert(limitWarningLedger)
    .values(values)
    .onConflictDoUpdate({
      target: [limitWarningLedger.workspaceId, limitWarningLedger.limitKey],
      set: {
        lastNotifiedState: values.lastNotifiedState,
        dismissedForApproach: values.dismissedForApproach,
      },
    })
    .run()
}

export function dismissedFor(workspaceId: string, limitKey: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .select({ d: limitWarningLedger.dismissedForApproach })
      .from(limitWarningLedger)
      .where(
        and(
          eq(limitWarningLedger.workspaceId, workspaceId),
          eq(limitWarningLedger.limitKey, limitKey),
        ),
      )
      .get()?.d ?? false
  )
}
