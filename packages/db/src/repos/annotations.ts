import { and, eq, inArray, isNull } from 'drizzle-orm'
import type { AnnotationRecord } from '@learning-hub/core/annotations/types'
import { getDb, type LearningHubDB } from '../client'
import { cards, decks, highlights, sources } from '../schema'
import { withTransaction } from '../transaction'

/**
 * Annotation review reads and bulk edits (bundle 8c). Highlights are device-local rows joined
 * with their source. No migration: bulk "delete" is a reversible discard (`triaged = 2`)
 * because the table has no trash column. The previous states come back to the caller so the
 * UI can undo exactly.
 */

/** Hard ceiling on one bulk request, so a runaway client cannot rewrite the whole table. */
export const MAX_BULK_IDS = 1000

/**
 * The workspace filter for a read over highlights.
 *
 * A highlight carries no workspace of its own: its source does, so the comparison happens through
 * `sources`. `null` is the install's own content, and `eq(column, null)` compiles and never matches,
 * which is the quiet way to lose every row.
 */
function inWorkspace(column: Parameters<typeof isNull>[0], workspaceId: string | null) {
  return workspaceId === null ? isNull(column) : eq(column, workspaceId)
}

export function listAnnotations(
  opts: { db?: LearningHubDB; workspaceId?: string | null } = {},
): AnnotationRecord[] {
  const db = opts.db ?? getDb()
  const query = db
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
  // A caller that names a workspace only sees the highlights whose source it owns (#6433).
  const scoped =
    opts.workspaceId === undefined
      ? query
      : query.where(inWorkspace(sources.workspaceId, opts.workspaceId))
  return scoped.orderBy(highlights.id).all()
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
  opts: { db?: LearningHubDB; workspaceId?: string | null } = {},
): BulkAnnotationResult {
  const unique = [...new Set(ids)]
  if (unique.length > MAX_BULK_IDS)
    throw new RangeError(`at most ${MAX_BULK_IDS} highlights per request`)
  const target = action === 'keep' ? 1 : 2
  return withTransaction((tx) => {
    // The ids come from the request and `triaged` is a write, so a caller that names a workspace
    // reaches only the highlights whose source it owns (#6433). An unscoped caller keeps the read
    // it had: its table is the whole install by contract.
    const rows = unique.length
      ? opts.workspaceId === undefined
        ? tx
            .select({ id: highlights.id, triaged: highlights.triaged })
            .from(highlights)
            .where(inArray(highlights.id, unique))
            .all()
        : tx
            .select({ id: highlights.id, triaged: highlights.triaged })
            .from(highlights)
            .innerJoin(sources, eq(sources.id, highlights.sourceId))
            .where(
              and(
                inArray(highlights.id, unique),
                inWorkspace(sources.workspaceId, opts.workspaceId),
              ),
            )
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
  opts: { db?: LearningHubDB; workspaceId?: string | null } = {},
): number {
  if (changed.length > MAX_BULK_IDS)
    throw new RangeError(`at most ${MAX_BULK_IDS} highlights per request`)
  const target = action === 'keep' ? 1 : 2
  return withTransaction((tx) => {
    // The ids in an undo come back from the client, so an undo is scoped the same way the triage
    // was (#6433).
    const reachable =
      opts.workspaceId === undefined || changed.length === 0
        ? null
        : new Set(
            tx
              .select({ id: highlights.id })
              .from(highlights)
              .innerJoin(sources, eq(sources.id, highlights.sourceId))
              .where(
                and(
                  inArray(
                    highlights.id,
                    changed.map((c) => c.id),
                  ),
                  inWorkspace(sources.workspaceId, opts.workspaceId),
                ),
              )
              .all()
              .map((r) => r.id),
          )
    let restored = 0
    for (const c of changed) {
      if (reachable && !reachable.has(c.id)) continue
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

export const MAX_CARDS_FROM_HIGHLIGHTS = 50

export interface HighlightCardInput {
  highlightId: number
  front: string
  /** Defaults to the highlight text. */
  back?: string
}

export interface CreateHighlightCardsResult {
  created: Array<{ highlightId: number; cardId: number }>
  /** Highlights that already have a card (nothing is created twice). */
  skippedLinked: number[]
  /** Highlights that do not exist or have an empty front or back. */
  skippedInvalid: number[]
}

/**
 * CLP-012: turn reviewed highlight drafts into basic cards in a deck the learner picked, and
 * link each highlight to its new card. One transaction. Returns null for an unknown deck.
 * Kept highlights stay kept; a new highlight becomes kept because the learner accepted it.
 */
export function createCardsFromHighlights(
  deckId: number,
  items: HighlightCardInput[],
  /**
   * `sourceWorkspaceId` is required on purpose: a highlight reaches its workspace only through its
   * source, and the highlight's text becomes the card's back, so reading the highlight by id alone
   * copies another workspace's quote into the caller's deck (#2421). The reading family keeps its
   * install content under `local`, which is why this is the source workspace rather than the deck's.
   */
  opts: { now?: Date; db?: LearningHubDB; sourceWorkspaceId: string },
): CreateHighlightCardsResult | null {
  if (items.length > MAX_CARDS_FROM_HIGHLIGHTS) items = items.slice(0, MAX_CARDS_FROM_HIGHLIGHTS)
  const db = opts.db ?? getDb()
  const [deck] = db.select().from(decks).where(eq(decks.id, deckId)).limit(1).all()
  if (!deck) return null
  const due = (opts.now ?? new Date()).toISOString()
  return withTransaction((tx) => {
    const scopedDeck = tx
      .select({ workspaceId: decks.workspaceId })
      .from(decks)
      .where(eq(decks.id, deckId))
      .get()
    const out: CreateHighlightCardsResult = { created: [], skippedLinked: [], skippedInvalid: [] }
    const seen = new Set<number>()
    for (const it of items) {
      if (seen.has(it.highlightId)) continue
      seen.add(it.highlightId)
      const [row] = tx
        .select()
        .from(highlights)
        .innerJoin(sources, eq(highlights.sourceId, sources.id))
        .where(
          and(
            eq(highlights.id, it.highlightId),
            eq(sources.workspaceId, opts.sourceWorkspaceId),
          ),
        )
        .limit(1)
        .all()
      const h = row?.highlights
      const front = it.front.trim()
      const back = (it.back ?? h?.text ?? '').trim()
      if (!h || !front || !back) {
        out.skippedInvalid.push(it.highlightId)
        continue
      }
      if (h.cardId !== null) {
        out.skippedLinked.push(it.highlightId)
        continue
      }
      const [card] = tx
        .insert(cards)
        .values({
          deckId,
          workspaceId: scopedDeck?.workspaceId ?? null,
          type: 'basic',
          content: { basic: { front, back } },
          due,
          source: 'highlight',
        })
        .returning()
        .all()
      tx.update(highlights)
        .set({ cardId: card!.id, triaged: h.triaged === 0 ? 1 : h.triaged })
        .where(eq(highlights.id, h.id))
        .run()
      out.created.push({ highlightId: h.id, cardId: card!.id })
    }
    return out
  }, db)
}
