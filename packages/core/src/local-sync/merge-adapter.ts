/**
 * Merge adapter for local sync sessions (spec 26-local-sync LSYN-006/007/008).
 *
 * The merge rules themselves live in the existing `mergeBackup` (packages/db/src/sync.ts):
 * natural-key identity, exact dedupe on leaf tables, tombstone union with newer-delete-wins,
 * LWW on mutable fields, ID remapping across foreign keys, and FSRS-6 replay for cards that
 * gained review entries - all inside one transaction that rolls back completely on failure
 * (LSYN-006 rules 3 through 6, LSYN-007, LSYN-008). This adapter is the runtime-neutral seam
 * between a session and that engine: the db package injects an executor bound to
 * `mergeBackup`, and the session gets back either the summary counts LSYN-006 requires or a
 * classified failure.
 *
 * Failure classification drives the UI and retry behavior:
 * - A rejected payload (schema violation with the path of the first issue, or unknown tables
 *   listed by name) is a transfer-stage failure: nothing was written, the session may offer
 *   a retry after the peer sends a good set (LSYN-006 rules 1 and 2).
 * - Any other executor failure is a merge-stage failure: the transaction rolled back, the
 *   database is untouched, and the session must NOT auto-retry - a merge error needs a log
 *   look first (LSYN-037 rule 3).
 *
 * Merging the same payload twice changes nothing the second time (LSYN-006 acceptance); that
 * idempotency is a `mergeBackup` property exercised by the db-side two-device fixtures, not
 * something this adapter re-implements.
 */
import type { SessionDoneCounts } from './session'
import { checkChangeSetTables, type SyncTableAllowlist } from './allowlist'

/** What the executor reports for one applied change set (superset of the session counts). */
export interface MergeApplyReport {
  inserted: number
  updated: number
  tombstoned: number
  /** Cards whose FSRS-6 state was replayed after the merge; the session's cardsToReplay. */
  rescheduledCards: number
}

/**
 * The db-side binding of `mergeBackup`. Applies one validated change set in a single
 * transaction. Contract on failure: throw an Error named `ValidationError` for a rejected
 * payload (schema path or unknown tables in the message); anything else means the write
 * phase failed and rolled back.
 */
export interface SessionMergeExecutor {
  merge(changeSet: unknown): Promise<MergeApplyReport> | MergeApplyReport
}

export type MergeApplyResult =
  | { ok: true; counts: SessionDoneCounts }
  | {
      ok: false
      stage: 'transfer' | 'merge'
      code: 'invalid-manifest'
      message: string
    }

function nonNegativeInt(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0
  return Math.floor(value)
}

/**
 * Applies one remote change set through the injected executor and classifies the outcome for
 * the session summary (LSYN-006 API: `{inserted, updated, tombstoned, cardsToReplay}`).
 */
export async function applyRemoteChangeSet(
  executor: SessionMergeExecutor,
  changeSet: unknown,
  options: { tables?: SyncTableAllowlist; log?: (line: string) => void } = {},
): Promise<MergeApplyResult> {
  // LSYN-034 rule 3: the allowlist runs before the executor, so a change set naming a
  // device-local table never reaches the merge engine and never writes anything.
  if (options.tables) {
    const verdict = checkChangeSetTables(changeSet, options.tables)
    if (!verdict.ok) {
      options.log?.(verdict.message)
      return { ok: false, stage: 'transfer', code: 'invalid-manifest', message: verdict.message }
    }
  }
  let report: MergeApplyReport
  try {
    report = await executor.merge(changeSet)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    // Rejected payload: nothing was written. Everything else: merge stage, rolled back.
    const stage = err instanceof Error && err.name === 'ValidationError' ? 'transfer' : 'merge'
    return { ok: false, stage, code: 'invalid-manifest', message }
  }
  return {
    ok: true,
    counts: {
      inserted: nonNegativeInt(report.inserted),
      updated: nonNegativeInt(report.updated),
      tombstoned: nonNegativeInt(report.tombstoned),
      cardsToReplay: nonNegativeInt(report.rescheduledCards),
    },
  }
}
