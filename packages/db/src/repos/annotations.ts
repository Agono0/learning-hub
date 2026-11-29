import { and, eq, inArray } from 'drizzle-orm'
import type { AnnotationRecord } from '@learning-hub/core'
import { getDb, type LearningHubDB } from '../index'
import { highlights, sources } from '../schema'
import { withTransaction } from '../transaction'

/**
 * Annotation review reads and bulk edits (bundle 8c). Highlights are device-local rows joined
 * with their source. No migration: bulk "delete" is a reversible discard (`triaged = 2`)
 * because the table has no trash column. The previous states come back to the caller so the
 * UI can undo exactly.
 */

/** Hard ceiling on one bulk request, so a runaway client cannot rewrite the whole table. */
export const MAX_BULK_IDS = 1000

export function listAnnotations(opts: { db?: LearningHubDB } = {}): AnnotationRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      id: highlights.id,
      sourceId: highlights.sourceId,
      sourceTitle: sources.title,
      sourceUrl: sources.url,
      sourceAddedAt: sources.addedAt,
      sourceLastReadAt: sources.lastReadAt,
      text: highlights.text,
      note: highlights.note,
      triaged: highlights.triaged,
      cardId: highlights.cardId,
      createdAt: highlights.createdAt,
    })
    .from(highlights)
    .innerJoin(sources, eq(sources.id, highlights.sourceId))
    .orderBy(highlights.id)
    .all()
}

export type BulkAnnotationAction = 'keep' | 'discard'

export interface BulkAnnotationResult {
  /** Highlights that changed, with the state each had before, for an exact undo. */
  changed: Array<{ id: number; previous: number }>
  /** Ids that do not exist. */
  missing: number[]
}

/** Moves highlights to kept (1) or discarded (2). Unchanged rows are not reported. */
export function bulkTriageAnnotations(
  ids: number[],
  action: BulkAnnotationAction,
  opts: { db?: LearningHubDB } = {},
): BulkAnnotationResult {
  const unique = [...new Set(ids)]
  if (unique.length > MAX_BULK_IDS)
    throw new RangeError(`at most ${MAX_BULK_IDS} highlights per request`)
  const target = action === 'keep' ? 1 : 2
  return withTransaction((tx) => {
    const rows = unique.length
      ? tx
          .select({ id: highlights.id, triaged: highlights.triaged })
          .from(highlights)
          .where(inArray(highlights.id, unique))
          .all()
      : []
    const found = new Set(rows.map((r) => r.id))
    const changed = rows
      .filter((r) => r.triaged !== target)
      .map((r) => ({ id: r.id, previous: r.triaged as number }))
    for (const c of changed) {
      tx.update(highlights)
        .set({ triaged: target as never })
        .where(eq(highlights.id, c.id))
        .run()
    }
    return { changed, missing: unique.filter((id) => !found.has(id)) }
  }, opts.db)
}

/** Undo for a bulk triage: puts each highlight back to its previous state, only if it still has the state the bulk set. */
export function undoBulkTriage(
  changed: Array<{ id: number; previous: number }>,
  action: BulkAnnotationAction,
  opts: { db?: LearningHubDB } = {},
): number {
  if (changed.length > MAX_BULK_IDS)
    throw new RangeError(`at most ${MAX_BULK_IDS} highlights per request`)
  const target = action === 'keep' ? 1 : 2
  return withTransaction((tx) => {
    let restored = 0
    for (const c of changed) {
      const res = tx
        .update(highlights)
        .set({ triaged: c.previous as never })
        .where(and(eq(highlights.id, c.id), eq(highlights.triaged, target as never)))
        .run()
      restored += res.changes
    }
    return restored
  }, opts.db)
}
