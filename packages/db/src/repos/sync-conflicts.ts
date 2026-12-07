/**
 * Merge conflicts this device kept (migration 426, spec 26 LSYN-033).
 *
 * The merge engine already decides conflicts: last-write-wins for most fields, and a surfaced
 * conflict for a prose field changed on both sides inside the window. What it did not do is
 * remember. The session response carried the list, the toast showed it, and then it was gone: a
 * person who was not looking at that moment had no way to find out what changed or to settle it.
 *
 * Rules encoded here:
 * - A conflict row is written once per session and field; recording the same one twice is a no-op.
 * - Resolving is a decision, not a deletion. `resolution` says which side the person chose, and the
 *   losing value stays in the row so the choice can be explained later.
 * - Listing defaults to unresolved, newest first, because that is the only list a person acts on.
 */
import { and, count, desc, eq, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { syncConflicts, type SyncConflictRow } from '../schema'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB }

/** Which side a person kept. `kept_both` means the two values live on as separate records. */
export type ConflictResolution = 'keep_local' | 'keep_remote' | 'kept_both'

export const CONFLICT_RESOLUTIONS: readonly ConflictResolution[] = [
  'keep_local',
  'keep_remote',
  'kept_both',
]

export interface ConflictInput {
  sessionId: string
  peerId: string
  subjectTable: string
  subjectId: string
  field: string
  /** Which side the merge took. */
  winner: 'incoming' | 'local'
  localValue?: string | null
  remoteValue?: string | null
  createdAt: number
}

/** A stable id for one conflict: the same session and field never produce two rows. */
export function conflictId(input: {
  sessionId: string
  subjectTable: string
  subjectId: string
  field: string
}): string {
  return `${input.sessionId}:${input.subjectTable}:${input.subjectId}:${input.field}`
}

/** Records a batch of conflicts from one session. Returns how many were new. */
export function recordSyncConflicts(inputs: readonly ConflictInput[], opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  let added = 0
  withTransaction((tx) => {
    for (const input of inputs) {
      const id = conflictId(input)
      const existing = tx.select().from(syncConflicts).where(eq(syncConflicts.id, id)).get()
      if (existing) continue
      tx.insert(syncConflicts)
        .values({
          id,
          sessionId: input.sessionId,
          peerId: input.peerId,
          subjectTable: input.subjectTable,
          subjectId: input.subjectId,
          field: input.field,
          winner: input.winner,
          localValue: input.localValue ?? null,
          remoteValue: input.remoteValue ?? null,
          createdAt: input.createdAt,
          resolvedAt: null,
          resolution: null,
        })
        .run()
      added += 1
    }
  }, db)
  return added
}

export interface ListConflictsOptions extends Opts {
  unresolvedOnly?: boolean
  limit?: number
  peerId?: string
}

/** Conflicts, newest first. Unresolved only unless asked otherwise. */
export function listSyncConflicts(options: ListConflictsOptions = {}): SyncConflictRow[] {
  const db = options.db ?? getDb()
  const limit = Math.max(1, Math.min(options.limit ?? 50, 200))
  const where = options.peerId
    ? options.unresolvedOnly === false
      ? eq(syncConflicts.peerId, options.peerId)
      : and(eq(syncConflicts.peerId, options.peerId), isNull(syncConflicts.resolvedAt))
    : options.unresolvedOnly === false
      ? undefined
      : isNull(syncConflicts.resolvedAt)
  const rows = where
    ? db.select().from(syncConflicts).where(where).orderBy(desc(syncConflicts.createdAt)).all()
    : db.select().from(syncConflicts).orderBy(desc(syncConflicts.createdAt)).all()
  return rows.slice(0, limit)
}

/**
 * Settles one conflict. Resolving twice keeps the first answer: the second call returns the row as
 * it stands rather than overwriting a decision the person already made.
 */
export function resolveSyncConflict(
  id: string,
  resolution: ConflictResolution,
  opts: Opts & { at?: number } = {},
): SyncConflictRow | null {
  const db = opts.db ?? getDb()
  const existing = db.select().from(syncConflicts).where(eq(syncConflicts.id, id)).get()
  if (!existing) return null
  if (existing.resolvedAt !== null) return existing
  const [updated] = db
    .update(syncConflicts)
    .set({ resolvedAt: opts.at ?? Date.now(), resolution })
    .where(eq(syncConflicts.id, id))
    .returning()
    .all()
  return updated ?? null
}

export interface ConflictSummary {
  unresolved: number
  resolved: number
  /** The peers with at least one unresolved conflict, worst first. */
  byPeer: { peerId: string; unresolved: number }[]
}

export function syncConflictSummary(opts: Opts = {}): ConflictSummary {
  const db = opts.db ?? getDb()
  const all = db.select().from(syncConflicts).all()
  const unresolved = all.filter((row) => row.resolvedAt === null)
  const counts = new Map<string, number>()
  for (const row of unresolved) counts.set(row.peerId, (counts.get(row.peerId) ?? 0) + 1)
  return {
    unresolved: unresolved.length,
    resolved: all.length - unresolved.length,
    byPeer: [...counts.entries()]
      .map(([peerId, n]) => ({ peerId, unresolved: n }))
      .sort((a, b) => b.unresolved - a.unresolved || a.peerId.localeCompare(b.peerId)),
  }
}

/** True when the field has an unresolved conflict, used to mark a record in a list. */
export function hasUnresolvedConflict(
  subjectTable: string,
  subjectId: string,
  opts: Opts = {},
): boolean {
  const db = opts.db ?? getDb()
  const row = db
    .select({ n: count() })
    .from(syncConflicts)
    .where(
      and(
        eq(syncConflicts.subjectTable, subjectTable),
        eq(syncConflicts.subjectId, subjectId),
        isNull(syncConflicts.resolvedAt),
      ),
    )
    .get()
  return (row?.n ?? 0) > 0
}
