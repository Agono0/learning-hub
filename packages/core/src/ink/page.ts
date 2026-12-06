/**
 * Ink page storage contract (spec 18/01 INK-001): what a stroke batch may contain and how a page is
 * addressed. Pure validation shared by the API route and the client, so both refuse the same input.
 */
import { decodeStroke, type InkStroke } from './index'

/**
 * What an ink page may hang off. `pdf-page` is the reader's per-page layer: owner id
 * `<documentId>-<page>` (apps/web/src/ui/PdfReader.tsx:165), and the type spec 18/01 names for it
 * (`pdf_page`, INK-001). It was missing here, so every load and every save from the reader was
 * refused as a bad owner and the layer could never draw.
 */
export const INK_OWNER_TYPES = ['note', 'source', 'document', 'review', 'page', 'pdf-page'] as const
export type InkOwnerType = (typeof INK_OWNER_TYPES)[number]

export const MAX_BATCH_STROKES = 200
export const MAX_PAGE_STROKES = 20000
export const MAX_PAGE_SIZE = 20000
export const MAX_OWNER_ID = 128

export function isInkOwnerType(v: string): v is InkOwnerType {
  return (INK_OWNER_TYPES as readonly string[]).includes(v)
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
