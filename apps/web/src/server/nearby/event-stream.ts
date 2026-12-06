/**
 * The producer side of the sync history-event stream (spec 26 LSYN-030).
 *
 * A merge is the moment this device learns that rows changed. The stream records that as
 * references: the table, the row id and nothing else, because the record itself stays the only
 * source of truth for its values.
 *
 * A failure here is not swallowed. If the append throws, the caller gets an error and says so: a
 * merged change with no event is a gap that a listener cannot detect, and a gap is worse than a
 * loud failure.
 */
import * as syncEventsRepo from '@learning-hub/db/repos/sync-events'

/** The shape of a change set envelope, as far as this module needs to see it. */
interface ChangeSetLike {
  tables?: Record<string, unknown>
}

/** One row's identity inside a change set: the id when it has one, else the natural key string. */
function subjectIdOf(row: Record<string, unknown>): string | null {
  const candidate = row.id ?? row.uuid ?? row.key
  if (typeof candidate === 'string' && candidate.length > 0) return candidate
  if (typeof candidate === 'number' && Number.isFinite(candidate)) return String(candidate)
  return null
}

export interface MergedEventsResult {
  appended: number
  /** Tables whose rows had no usable identity; counted so a caller can see the gap. */
  skippedRows: number
}

/**
 * Appends one event per row a merge applied, naming the table and the row. `hlc` is the merge time
 * for every event in the batch: the merge is one transaction, so its rows share one clock.
 */
export function recordMergedChangeSet(input: {
  changeSet: unknown
  peerId: string
  at: number
}): MergedEventsResult {
  const tables = (input.changeSet as ChangeSetLike | null)?.tables
  if (!tables || typeof tables !== 'object') {
    throw new Error('event stream: change set has no tables to record')
  }
  // A mutable array on purpose: the repo takes a readonly list, and building one with `push`
  // needs a type that admits it. Assigning the array to the readonly parameter is the safe
  // direction, the reverse is what the compiler refused.
  const events: Array<Parameters<typeof syncEventsRepo.appendSyncEvents>[0][number]> = []
  let skippedRows = 0
  for (const [table, rows] of Object.entries(tables)) {
    if (!Array.isArray(rows)) continue
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue
      const subjectId = subjectIdOf(row as Record<string, unknown>)
      if (!subjectId) {
        skippedRows += 1
        continue
      }
      events.push({
        id: `merge:${input.peerId}:${table}:${subjectId}:${input.at}`,
        kind: 'remote_change',
        subjectTable: table,
        subjectId,
        changed: [],
        peerId: input.peerId,
        hlc: input.at,
        at: input.at,
      })
    }
  }
  const appended = syncEventsRepo.appendSyncEvents(events)
  return { appended, skippedRows }
}
