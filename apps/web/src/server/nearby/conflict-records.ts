/**
 * Turning a merge's conflict decisions into rows this device keeps (spec 26 LSYN-033).
 *
 * The merge engine reports a conflict per table: which columns disagreed, which side won, and the two
 * clocks. It does not report a row id, because the decision is made over the table's change set
 * rather than over a single record. So a record here names the table and the columns, and says the
 * row is not identified: claiming an id the engine never gave would be inventing one.
 *
 * Two things this module refuses to do:
 * - It does not record a session with no conflicts as if it had some.
 * - It does not throw into a finished session. The merge already happened and its result is the
 *   person's data; a failure to write the record is returned so the route can report it, not raised
 *   as if the sync had failed.
 */
import type { type LearningHubDB } from '@learning-hub/db/client'
import * as syncConflictsRepo from '@learning-hub/db/repos/sync-conflicts'
import type { ObservedConflict } from './session-runner'

/** The subject id used when the engine reported a table-level decision rather than a row. */
export const UNIDENTIFIED_SUBJECT = ''

export interface RecordConflictsInput {
  conflicts: readonly ObservedConflict[]
  sessionId: string
  peerId: string
  at: number
  db?: LearningHubDB
}

export interface RecordConflictsResult {
  recorded: number
  error: string | null
}

/** Records every column-level decision from one session, deduplicated by session, table and field. */
export function recordSessionConflicts(input: RecordConflictsInput): RecordConflictsResult {
  if (input.conflicts.length === 0) return { recorded: 0, error: null }
  const rows = input.conflicts.flatMap((conflict) =>
    conflict.columns.map((column) => ({
      sessionId: input.sessionId,
      peerId: input.peerId,
      subjectTable: conflict.table,
      subjectId: UNIDENTIFIED_SUBJECT,
      field: column,
      winner: conflict.winner,
      localValue: conflict.localAt,
      remoteValue: conflict.incomingAt,
      createdAt: input.at,
    })),
  )
  try {
    return {
      recorded: syncConflictsRepo.recordSyncConflicts(rows, input.db ? { db: input.db } : {}),
      error: null,
    }
  } catch (err) {
    return { recorded: 0, error: err instanceof Error ? err.message : 'conflict record failed' }
  }
}
