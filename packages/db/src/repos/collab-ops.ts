/**
 * Learning HUB, collaboration op log repository (migration 392, spec 09 COL-001).
 *
 * Storage only: validation and the merge rules live in `@learning-hub/core/collab-merge`. Rows are
 * appended and never edited. A repeated op key on a page is ignored, so sending a batch twice is safe.
 */
import { and, asc, eq, gt, max } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { collabOps, type CollabOpRow } from '../schema'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: number }

export interface StoredOp {
  opKey: string
  replica: string
  /** The op as JSON text. The caller has already validated it. */
  opJson: string
  /**
   * The settled principal that wrote the op (COL-010 rule 5). Null or absent when the caller has no
   * settled identity - an older client, or a local edit with no session - and the row then reads back
   * as an unknown actor instead of borrowing the replica id, which names a browser and not a person.
   */
  actorId?: string | null
}

/** Append a batch in one transaction. Returns how many were new and the page's last sequence number. */
export function appendOps(
  pageId: string,
  ops: readonly StoredOp[],
  opts: Opts = {},
): { added: number; lastSeq: number } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  let added = 0
  withTransaction((tx) => {
    for (const op of ops) {
      const res = tx
        .insert(collabOps)
        .values({
          pageId,
          opKey: op.opKey,
          replica: op.replica,
          opJson: op.opJson,
          actorId: op.actorId ?? null,
          createdAt: now,
        })
        .onConflictDoNothing()
        .run()
      added += res.changes
    }
    return null
  }, db)
  return { added, lastSeq: lastSeq(pageId, { db }) }
}

export function lastSeq(pageId: string, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const row = db
    .select({ top: max(collabOps.id) })
    .from(collabOps)
    .where(eq(collabOps.pageId, pageId))
    .get()
  return row?.top ?? 0
}

/** Ops after `afterSeq` in arrival order, at most `limit`. */
export function listOpsSince(
  pageId: string,
  afterSeq: number,
  limit: number,
  opts: Opts = {},
): CollabOpRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(collabOps)
    .where(and(eq(collabOps.pageId, pageId), gt(collabOps.id, afterSeq)))
    .orderBy(asc(collabOps.id))
    .limit(limit)
    .all()
}
