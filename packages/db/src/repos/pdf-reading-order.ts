/**
 * Reading order per page (spec 18/07 RAX-003, migration 412).
 *
 * A correction is stored as a version, never as an update or a delete: the current order is the highest
 * version and the history is the versions below it. Undo appends the order that was current before, so the
 * table is append-only and a device that syncs the page later sees the same history rather than resurrecting
 * a row another device deleted. A page is back to its detected order when the newest version holds no blocks,
 * which is why an empty order is refused from a reader and written only by an undo that has nothing to fall
 * back to.
 */
import { and, desc, eq, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { pdfReadingOrder } from '../schema'

type Opts = { db?: LearningHubDB; now?: () => string }

export interface ReadingOrderVersion {
  version: number
  blockIds: string[]
  /** A correction the reader made, or the undo of one. */
  kind: 'correct' | 'undo'
  createdAt: string
}

export interface PageReadingOrder {
  documentId: string
  page: number
  /** The current order, or null when the page was never corrected. */
  current: ReadingOrderVersion | null
  /** Corrections, newest first, current included. */
  versions: ReadingOrderVersion[]
}

const nowIso = (opts?: Opts) => (opts?.now ?? (() => new Date().toISOString()))()

/** How many versions a page keeps, so an undo has something to go back to without unbounded rows. */
export const READING_ORDER_MAX_VERSIONS = 20

function parseIds(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

function toVersion(row: typeof pdfReadingOrder.$inferSelect): ReadingOrderVersion {
  return {
    version: row.version,
    blockIds: parseIds(row.blockIds),
    kind: row.kind === 'undo' ? 'undo' : 'correct',
    createdAt: row.createdAt,
  }
}

export function getPageReadingOrder(
  documentId: string,
  page: number,
  opts?: Opts,
): PageReadingOrder {
  const db = opts?.db ?? getDb()
  const rows = db
    .select()
    .from(pdfReadingOrder)
    .where(and(eq(pdfReadingOrder.documentId, documentId), eq(pdfReadingOrder.page, page)))
    .orderBy(desc(pdfReadingOrder.version))
    .limit(READING_ORDER_MAX_VERSIONS)
    .all()
  const versions = rows.map(toVersion)
  const top = versions[0]
  // An undo that has nothing to fall back to records an empty order, which means "no correction".
  const current = top && top.blockIds.length > 0 ? top : null
  return { documentId, page, current, versions }
}

export type PutReadingOrderResult =
  | { ok: true; current: ReadingOrderVersion; versions: ReadingOrderVersion[] }
  | { ok: false; error: 'empty_order' | 'duplicate_block' | 'too_many_blocks' }

export const READING_ORDER_MAX_BLOCKS = 5000

/**
 * Appends a correction. The order must be a non-empty list of distinct block ids: an order that names a block
 * twice is not a reading order, and an empty one would erase the page for a screen reader.
 */
export function putPageReadingOrder(
  input: { documentId: string; page: number; blockIds: string[] },
  opts?: Opts,
): PutReadingOrderResult {
  const ids = input.blockIds.map((id) => id.trim()).filter((id) => id !== '')
  if (ids.length === 0) return { ok: false, error: 'empty_order' }
  if (ids.length > READING_ORDER_MAX_BLOCKS) return { ok: false, error: 'too_many_blocks' }
  if (new Set(ids).size !== ids.length) return { ok: false, error: 'duplicate_block' }

  const db = opts?.db ?? getDb()
  const createdAt = nowIso(opts)
  const highest = db
    .select({ version: sql<number>`coalesce(max(${pdfReadingOrder.version}), 0)` })
    .from(pdfReadingOrder)
    .where(
      and(eq(pdfReadingOrder.documentId, input.documentId), eq(pdfReadingOrder.page, input.page)),
    )
    .get()
  const version = Number(highest?.version ?? 0) + 1
  db.insert(pdfReadingOrder)
    .values({
      documentId: input.documentId,
      page: input.page,
      version,
      blockIds: JSON.stringify(ids),
      kind: 'correct',
      createdAt,
    })
    .run()
  const after = getPageReadingOrder(input.documentId, input.page, opts)
  return { ok: true, current: after.current!, versions: after.versions }
}

export type UndoReadingOrderResult =
  | { ok: true; current: ReadingOrderVersion | null; versions: ReadingOrderVersion[] }
  | { ok: false; error: 'nothing_to_undo' }

/**
 * Takes back the newest correction still in effect. The stack of corrections is the corrections in order minus
 * the undos, so a page corrected twice and undone twice is back to its detected order, and a new correction
 * after an undo starts a fresh stack. Nothing is deleted: the undo is a row of its own, so a second device
 * syncing the page sees the same history.
 */
export function undoPageReadingOrder(
  documentId: string,
  page: number,
  opts?: Opts,
): UndoReadingOrderResult {
  const db = opts?.db ?? getDb()
  const after = getPageReadingOrder(documentId, page, opts)
  if (!after.current) return { ok: false, error: 'nothing_to_undo' }
  const corrections = after.versions
    .filter((version) => version.kind === 'correct')
    .map((version) => version.blockIds)
    .reverse()
  const undos = after.versions.filter((version) => version.kind === 'undo').length
  const depth = corrections.length - undos
  if (depth <= 0) return { ok: false, error: 'nothing_to_undo' }
  const restored = depth - 1 > 0 ? corrections[depth - 2]! : []
  const version = after.versions[0]!.version + 1
  db.insert(pdfReadingOrder)
    .values({
      documentId,
      page,
      version,
      blockIds: JSON.stringify(restored),
      kind: 'undo',
      createdAt: nowIso(opts),
    })
    .run()
  const now = getPageReadingOrder(documentId, page, opts)
  return { ok: true, current: now.current, versions: now.versions }
}
