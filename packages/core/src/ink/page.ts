/**
 * Ink page storage contract (spec 18/01 INK-001): what a stroke batch may contain and how a page is
 * addressed. Pure validation shared by the API route and the client, so both refuse the same input.
 */
import { decodeStroke, type InkStroke } from './index'

export const INK_OWNER_TYPES = [
  'note',
  'source',
  'document',
  'review',
  'page',
  'pdf-page',
] as const
export type InkOwnerType = (typeof INK_OWNER_TYPES)[number]

export const MAX_BATCH_STROKES = 200
export const MAX_PAGE_STROKES = 20000
export const MAX_PAGE_SIZE = 20000
export const MAX_OWNER_ID = 128

export function isInkOwnerType(v: string): v is InkOwnerType {
  return (INK_OWNER_TYPES as readonly string[]).includes(v)
}

/**
 * The owner types whose id names a reader source. Ink on one of these belongs to that row's
 * workspace, so the routes ask the reader's own guard which workspace that is instead of trusting
 * the id. `pdf-page` is the reader's markup pen (#5116); `source` and `document` name a document
 * directly. `note`, `page` and `review` name no source and keep the owner-only rule.
 */
export const INK_SOURCE_OWNER_TYPES = ['source', 'document', 'pdf-page'] as const
export type InkSourceOwnerType = (typeof INK_SOURCE_OWNER_TYPES)[number]

export function isInkSourceOwnerType(v: string): v is InkSourceOwnerType {
  return (INK_SOURCE_OWNER_TYPES as readonly string[]).includes(v)
}

/**
 * A PDF page's ink owner: one owner per page of one document, so a page's strokes travel with the
 * page. The id is `<sourceId>-<page>` with the page 1-based, the numbering the reader shows. The
 * client and the route both build it through here, so the two halves cannot drift into a refusal
 * again: the reader asked for an owner type the list did not hold and the server said 400 (#5116).
 */
export function pdfPageOwnerId(sourceId: number, page: number): string {
  return `${sourceId}-${page}`
}

const PDF_PAGE_OWNER_RE = /^([1-9][0-9]*)-([1-9][0-9]*)$/

/** The document and page a `pdf-page` owner id names, or null when it names neither. */
export function parsePdfPageOwnerId(ownerId: string): { sourceId: number; page: number } | null {
  const m = PDF_PAGE_OWNER_RE.exec(ownerId)
  if (!m) return null
  const sourceId = Number(m[1])
  const page = Number(m[2])
  if (!Number.isSafeInteger(sourceId) || !Number.isSafeInteger(page)) return null
  return { sourceId, page }
}

/** The reader source an ink owner's strokes belong to, or null when the owner names no source. */
export function sourceIdOfInkOwner(ownerType: string, ownerId: string): number | null {
  if (!isInkSourceOwnerType(ownerType)) return null
  if (ownerType === 'pdf-page') return parsePdfPageOwnerId(ownerId)?.sourceId ?? null
  return /^[1-9][0-9]*$/.test(ownerId) ? Number(ownerId) : null
}

export interface StrokeInput {
  id: string
  payload: unknown
}

export type BatchError = 'empty' | 'too-large' | 'bad-id' | 'duplicate-id' | 'bad-payload'

export type BatchResult =
  | { ok: true; strokes: Array<{ id: string; stroke: InkStroke; payload: unknown }> }
  | { ok: false; error: BatchError; index?: number }

const STROKE_ID_RE = /^[A-Za-z0-9_.:-]{1,64}$/

/** Check a batch as a whole. One bad stroke refuses the batch, so a save never lands half done. */
export function validateStrokeBatch(batch: unknown): BatchResult {
  if (!Array.isArray(batch) || batch.length === 0) return { ok: false, error: 'empty' }
  if (batch.length > MAX_BATCH_STROKES) return { ok: false, error: 'too-large' }
  const seen = new Set<string>()
  const out: Array<{ id: string; stroke: InkStroke; payload: unknown }> = []
  for (let i = 0; i < batch.length; i++) {
    const item = batch[i] as Partial<StrokeInput> | null
    if (!item || typeof item.id !== 'string' || !STROKE_ID_RE.test(item.id))
      return { ok: false, error: 'bad-id', index: i }
    if (seen.has(item.id)) return { ok: false, error: 'duplicate-id', index: i }
    seen.add(item.id)
    const stroke = decodeStroke(item.id, item.payload)
    if (!stroke || stroke.points.length === 0) return { ok: false, error: 'bad-payload', index: i }
    out.push({ id: item.id, stroke, payload: item.payload })
  }
  return { ok: true, strokes: out }
}

/** A page's size in page units, or null when it is not a usable size. */
export function cleanPageSize(w: unknown, h: unknown): { width: number; height: number } | null {
  if (typeof w !== 'number' || typeof h !== 'number') return null
  if (!Number.isFinite(w) || !Number.isFinite(h)) return null
  if (w < 1 || h < 1 || w > MAX_PAGE_SIZE || h > MAX_PAGE_SIZE) return null
  return { width: w, height: h }
}
