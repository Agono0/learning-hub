/**
 * Capture intake storage (migration 611, spec 17.8 CRL-001, CRL-003, CRL-004).
 *
 * The write path for a capture is one route, and this is the storage behind the three rules that
 * route cannot answer from the row it is about to write:
 *
 * - the idempotency record: which item a client generated input id already produced, so a repeat
 *   returns that item instead of a second one (CRL-001);
 * - the recent captures at a URL, so a second device capturing the same page inside the window can
 *   be merged into the first (CRL-004);
 * - the merge log, so that merge can be undone for 24 hours (CRL-004 rule 5).
 *
 * Every decision stays in `@learning-hub/core/capture/*`: `repeatOutcome` decides created, repeated
 * or conflict, `dedupe` decides new, merge or ask, `canMerge`/`mergeCaptures` decide what the merge
 * looks like, and `undoMerge` decides whether the 24 hour window still allows a restore. This file
 * reads and writes rows for those answers and makes no rule of its own.
 */
import { and, desc, eq, gte, isNull, lt, or } from 'drizzle-orm'
import type { IdempotencyRecord } from '@learning-hub/core/capture/idempotency'
import {
  undoMerge,
  type CaptureVersion,
  type MergeLogEntry,
} from '@learning-hub/core/capture/merge'
import { getDb, type LearningHubDB } from '../client'
import { captureInputs, captureMergeLog, quickCaptures } from '../schema'
import { withTransaction } from '../transaction'
import { createQuickCaptureOnce } from './power-tools'

type Opts = { db?: LearningHubDB; now?: number }

/** A capture as the merge rules need it: the row plus the surface that produced it. */
export interface RecentCapture {
  id: number
  text: string
  sourceUrl: string | null
  tags: string[]
  capturedAt: number
  edited: boolean
}

const toRecent = (row: typeof quickCaptures.$inferSelect): RecentCapture => ({
  id: row.id,
  text: row.text,
  sourceUrl: row.sourceUrl,
  tags: row.tags ?? [],
  capturedAt: Date.parse(row.createdAt),
  // Nothing edits a capture's body today (the inbox accepts, defers or discards it), so no row is
  // ever marked edited. The column does not exist yet; when it does, this reads it and CAP-003
  // rule 4 starts refusing to merge an edited item instead of merging it.
  edited: false,
})

/** The idempotency record for an input id, or null when the id was never used. */
export function findInputRecord(inputId: string, opts: Opts = {}): IdempotencyRecord | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(captureInputs).where(eq(captureInputs.id, inputId)).get()
  if (!row) return null
  return {
    inputId: row.id,
    itemId: String(row.itemId),
    contentHash: row.contentHash,
    createdAt: Date.parse(row.createdAt),
  }
}

/** Store the input id with the item it produced, replacing an expired record for the same id. */
export function recordInput(
  data: {
    inputId: string
    itemId: number
    contentHash: string
    clientVersion?: string | null
    expiresAt: number
  },
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  pruneExpiredInputs(opts.now ?? Date.now(), opts)
  db.insert(captureInputs)
    .values({
      id: data.inputId,
      itemId: data.itemId,
      contentHash: data.contentHash,
      clientVersion: data.clientVersion ?? null,
      createdAt: new Date(opts.now ?? Date.now()).toISOString(),
      expiresAt: new Date(data.expiresAt).toISOString(),
    })
    .onConflictDoUpdate({
      target: captureInputs.id,
      set: {
        itemId: data.itemId,
        contentHash: data.contentHash,
        clientVersion: data.clientVersion ?? null,
        createdAt: new Date(opts.now ?? Date.now()).toISOString(),
        expiresAt: new Date(data.expiresAt).toISOString(),
      },
    })
    .run()
}

/**
 * Drop records whose 30 days are up (CRL-001 rule 4).
 *
 * `repeatOutcome` already reads an expired record as a new capture, so this is housekeeping rather
 * than the rule: it keeps the table from growing one row per capture forever, and it runs on the
 * write that would otherwise add to it.
 */
export function pruneExpiredInputs(now: number, opts: Opts = {}): void {
  const db = opts.db ?? getDb()
  db.delete(captureInputs)
    .where(lt(captureInputs.expiresAt, new Date(now).toISOString()))
    .run()
}

/** One capture row, for the repeat and merge answers. */
export function findCapture(id: number, opts: Opts = {}): typeof quickCaptures.$inferSelect | null {
  const db = opts.db ?? getDb()
  return db.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get() ?? null
}

/**
 * Who may see one capture: the member who captured it, and for the workspace owner the rows that predate
 * ownership (`owner_id` NULL). `listQuickCaptures` builds the same rule as SQL; this is the per-row form the
 * capture routes use, so a by-id read and the list cannot disagree about who owns what.
 */
export function captureInViewerScope(
  row: { ownerId: string | null },
  viewer: { actorId: string; isOwner: boolean },
): boolean {
  return row.ownerId === viewer.actorId || (row.ownerId === null && viewer.isOwner)
}

/** Captures at one URL made at or after `since`, newest first, for the merge decision. */
export function recentCapturesByUrl(
  data: { url: string; since: number },
  opts: Opts = {},
): RecentCapture[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(quickCaptures)
    .where(
      and(
        eq(quickCaptures.sourceUrl, data.url),
        gte(quickCaptures.createdAt, new Date(data.since).toISOString()),
        isNull(quickCaptures.discardedAt),
        // CAP-27: a private clip is never merged into, and never merged into another item.
        or(isNull(quickCaptures.privateContext), eq(quickCaptures.privateContext, false)),
      ),
    )
    .orderBy(desc(quickCaptures.createdAt))
    .all()
    .map(toRecent)
}

/** How many captures were made at or after `since`, for the capture rate limit. A discarded item still counts. */
export function countCapturesSince(since: number, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  return db
    .select({ id: quickCaptures.id })
    .from(quickCaptures)
    .where(gte(quickCaptures.createdAt, new Date(since).toISOString()))
    .all().length
}

/** Write what the merge produced onto the item that keeps the capture. */
export function mergeIntoItem(
  data: { itemId: number; text: string; tags: string[] },
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  db.update(quickCaptures)
    .set({ text: data.text, tags: data.tags })
    .where(eq(quickCaptures.id, data.itemId))
    .run()
}

/** Record one automatic merge, so the item menu can undo it for 24 hours. */
export function recordAutoMerge(
  data: {
    keptItemId: number
    mergedInputId: string
    original: CaptureVersion
  },
  opts: Opts = {},
): number {
  const db = opts.db ?? getDb()
  const [row] = db
    .insert(captureMergeLog)
    .values({
      keptItemId: data.keptItemId,
      mergedInputId: data.mergedInputId,
      mergedAt: new Date(opts.now ?? Date.now()).toISOString(),
      original: data.original as unknown as Record<string, unknown>,
    })
    .returning()
    .all()
  return row.id
}

export type UndoAutoMergeResult =
  | { ok: true; restoredItemId: number; mergeId: number }
  | { ok: false; status: number; error: string }

/**
 * Undo the newest automatic merge on an item (CRL-004 rule 5).
 *
 * `undoMerge` decides whether the 24 hours still allow it; this writes the second capture back as
 * its own item with the body, URL, tags and capture time it arrived with, and marks the log entry
 * undone. The merge row stays as the audit either way.
 */
export function undoAutoMerge(data: { itemId: number }, opts: Opts = {}): UndoAutoMergeResult {
  const now = opts.now ?? Date.now()
  return withTransaction((tx): UndoAutoMergeResult => {
    const row = tx
      .select()
      .from(captureMergeLog)
      .where(and(eq(captureMergeLog.keptItemId, data.itemId), isNull(captureMergeLog.undoneAt)))
      .orderBy(desc(captureMergeLog.id))
      .get()
    if (!row) return { ok: false, status: 404, error: 'No merge to undo on that capture.' }
    const original = row.original as unknown as CaptureVersion
    const log: MergeLogEntry = {
      keptItemId: String(row.keptItemId),
      mergedItemId: row.mergedInputId,
      mergedAt: Date.parse(row.mergedAt),
      original,
    }
    const decision = undoMerge(log, now)
    if (!decision.withinWindow)
      return { ok: false, status: 410, error: 'The 24 hours to undo this merge have passed.' }
    const restored = decision.restored
    if (restored === null)
      return { ok: false, status: 409, error: 'This merge has nothing to restore.' }
    const [created] = tx
      .insert(quickCaptures)
      .values({
        text: restored.body,
        sourceUrl: restored.url,
        tags: restored.tags,
        processed: false,
        createdAt: new Date(restored.capturedAt).toISOString(),
      })
      .returning()
      .all()
    tx.update(captureMergeLog)
      .set({ undoneAt: new Date(now).toISOString() })
      .where(eq(captureMergeLog.id, row.id))
      .run()
    return { ok: true, restoredItemId: created.id, mergeId: row.id }
  }, opts.db)
}

export interface InputRecordData {
  inputId: string
  contentHash: string
  clientVersion?: string | null
  expiresAt: number
}

/**
 * CRL-002 rule 1: the item, its conversion loss columns and its idempotency record commit together
 * or not at all. A throw on any write rolls all of them back, so a failed capture leaves zero rows
 * and a retry under the same id makes one item rather than a second.
 */
export function createCaptureWithRecord(
  data: Parameters<typeof createQuickCaptureOnce>[0],
  record: InputRecordData | null,
  opts: Opts = {},
): ReturnType<typeof createQuickCaptureOnce> {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const result = createQuickCaptureOnce(data, { db: handle })
    if (record !== null)
      recordInput({ ...record, itemId: result.capture.id }, { ...opts, db: handle })
    return result
  }, opts.db)
}

/** The merge path of the same rule: the merged body, the merge log row and the record commit together. */
export function mergeCaptureWithRecord(
  data: {
    itemId: number
    text: string
    tags: string[]
    mergedInputId: string
    original: CaptureVersion
  },
  record: InputRecordData | null,
  opts: Opts = {},
): void {
  withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    mergeIntoItem(
      { itemId: data.itemId, text: data.text, tags: data.tags },
      { ...opts, db: handle },
    )
    recordAutoMerge(
      { keptItemId: data.itemId, mergedInputId: data.mergedInputId, original: data.original },
      { ...opts, db: handle },
    )
    if (record !== null) recordInput({ ...record, itemId: data.itemId }, { ...opts, db: handle })
  }, opts.db)
}
