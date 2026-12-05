import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import type { PageTextLayer, WordBox } from '@learning-hub/core/ocr/layer'
import { getDb, type LearningHubDB } from '../client'
import { pageTextLayers, type PageTextLayerRow } from '../schema'

/**
 * The store path for a page's text layer (spec 18/15 TLR-003, migration 701).
 *
 * Reads and writes one row per revision. The shape handed to callers is the pure one from
 * `packages/core/src/ocr/layer.ts`, so the rules that decide what a layer is stay in core and this
 * file only moves rows. A page's newest layer is the one search reads; the older revisions stay so
 * a highlight anchored in one can still be shown (TLR-003 rule 7).
 */

export interface SaveLayerInput {
  pageId: string
  kind: PageTextLayer['kind']
  text: string
  boxes: readonly WordBox[]
  modelVersion?: string | null
  confidence?: number | null
  rtl?: boolean
  nowMs: number
}

function toLayer(row: PageTextLayerRow): PageTextLayer {
  return {
    pageId: row.pageId,
    kind: row.kind === 'recognized' ? 'recognized' : 'native',
    text: row.text,
    boxes: (row.boxesJson ?? []) as WordBox[],
    revision: row.revision,
    staleAtMs: row.staleAtMs ?? null,
    modelVersion: row.modelVersion ?? null,
    confidence: row.confidence ?? null,
    rtl: row.rtl === 1,
  }
}

/**
 * Rule 7: store a layer as the next revision of its page. The revision is read from the table, so
 * two writes in a row cannot land on the same number.
 */
export function savePageTextLayer(
  input: SaveLayerInput,
  opts: { db?: LearningHubDB } = {},
): PageTextLayer {
  const db = opts.db ?? getDb()
  const previous = db
    .select({ revision: pageTextLayers.revision })
    .from(pageTextLayers)
    .where(eq(pageTextLayers.pageId, input.pageId))
    .all()
  const revision = previous.reduce((top, row) => Math.max(top, row.revision), -1) + 1
  db.insert(pageTextLayers)
    .values({
      pageId: input.pageId,
      kind: input.kind,
      text: input.text,
      boxesJson: [...input.boxes],
      revision,
      staleAtMs: null,
      modelVersion: input.modelVersion ?? null,
      confidence: input.confidence ?? null,
      rtl: input.rtl ? 1 : 0,
      createdAt: new Date(input.nowMs).toISOString(),
    })
    .run()
  return {
    pageId: input.pageId,
    kind: input.kind,
    text: input.text,
    boxes: [...input.boxes],
    revision,
    staleAtMs: null,
    modelVersion: input.modelVersion ?? null,
    confidence: input.confidence ?? null,
    rtl: input.rtl === true,
  }
}

/** The layer search and the reader read: the newest revision of a page, or null when there is none. */
export function latestPageTextLayer(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): PageTextLayer | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(pageTextLayers)
    .where(eq(pageTextLayers.pageId, pageId))
    .orderBy(desc(pageTextLayers.revision))
    .limit(1)
    .get()
  return row ? toLayer(row) : null
}

/** Every revision of a page, newest first (TLR-003 rule 7). */
export function pageTextLayerRevisions(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): PageTextLayer[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(pageTextLayers)
    .where(eq(pageTextLayers.pageId, pageId))
    .orderBy(desc(pageTextLayers.revision))
    .all()
    .map(toLayer)
}

/** Rule 6: the layers go with their page. Returns how many rows went. */
export function dropPageTextLayers(pageId: string, opts: { db?: LearningHubDB } = {}): number {
  const db = opts.db ?? getDb()
  return db.delete(pageTextLayers).where(eq(pageTextLayers.pageId, pageId)).run().changes
}

/**
 * TLR-008 rules 2 and 3: mark a page's layers stale. A layer already stale keeps the time it went
 * stale, so a second page change does not move the mark.
 */
export function markPageTextLayerStale(
  pageId: string,
  nowMs: number,
  opts: { db?: LearningHubDB } = {},
): number {
  const db = opts.db ?? getDb()
  return db
    .update(pageTextLayers)
    .set({ staleAtMs: nowMs })
    .where(and(eq(pageTextLayers.pageId, pageId), isNull(pageTextLayers.staleAtMs)))
    .run().changes
}

/** TLR-008 rule 3: a re-filed document marks every layer stale. */
export function markAllPageTextLayersStale(
  nowMs: number,
  opts: { db?: LearningHubDB } = {},
): number {
  const db = opts.db ?? getDb()
  return db
    .update(pageTextLayers)
    .set({ staleAtMs: nowMs })
    .where(isNull(pageTextLayers.staleAtMs))
    .run().changes
}

/** TLR-008 rule 7: a rebuilt page loses its mark. */
export function clearPageTextLayerStale(pageId: string, opts: { db?: LearningHubDB } = {}): number {
  const db = opts.db ?? getDb()
  return db
    .update(pageTextLayers)
    .set({ staleAtMs: null })
    .where(eq(pageTextLayers.pageId, pageId))
    .run().changes
}

/** TLR-008 rules 4 and 5: the pages a rebuild covers, one entry per page. */
export function stalePageIds(opts: { db?: LearningHubDB } = {}): string[] {
  const db = opts.db ?? getDb()
  return db
    .select({ pageId: pageTextLayers.pageId })
    .from(pageTextLayers)
    .where(sql`${pageTextLayers.staleAtMs} IS NOT NULL`)
    .groupBy(pageTextLayers.pageId)
    .all()
    .map((row) => row.pageId)
}
