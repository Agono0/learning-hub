/**
 * Attachments of a capture item (migration 632, CAP-16).
 *
 * `addAttachment` is idempotent on the client id: the outbox sends the same id on every try, so a
 * retry returns the stored row and `created: false`. The bytes are base64 text; the route checks
 * the type and the cap before this is called, so this file makes no rule of its own.
 */
import { createHash } from 'node:crypto'
import { asc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { captureAttachments, type CaptureAttachmentRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: number }

/** An attachment without its bytes, for lists. */
export type CaptureAttachmentMeta = Omit<CaptureAttachmentRow, 'dataBase64'>

const meta = (row: CaptureAttachmentRow): CaptureAttachmentMeta => {
  const { dataBase64: _bytes, ...rest } = row
  return rest
}

export function addAttachment(
  data: {
    captureId: number
    clientId: string
    mimeType: string
    dataBase64: string
    /** The member who uploaded it; NULL only for rows written before attachments carried an owner. */
    ownerId?: string | null
  },
  opts: Opts = {},
): { attachment: CaptureAttachmentMeta; created: boolean } {
  const db = opts.db ?? getDb()
  const existing = db
    .select()
    .from(captureAttachments)
    .where(eq(captureAttachments.clientId, data.clientId))
    .get()
  if (existing) return { attachment: meta(existing), created: false }
  const bytes = Buffer.from(data.dataBase64, 'base64')
  const row = db
    .insert(captureAttachments)
    .values({
      captureId: data.captureId,
      ownerId: data.ownerId ?? null,
      clientId: data.clientId,
      mimeType: data.mimeType,
      byteSize: bytes.byteLength,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      dataBase64: data.dataBase64,
      createdAt: new Date(opts.now ?? Date.now()).toISOString(),
    })
    .returning()
    .get()
  return { attachment: meta(row), created: true }
}

export function listAttachments(captureId: number, opts: Opts = {}): CaptureAttachmentMeta[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(captureAttachments)
    .where(eq(captureAttachments.captureId, captureId))
    .orderBy(asc(captureAttachments.id))
    .all()
    .map(meta)
}

export function getAttachment(id: number, opts: Opts = {}): CaptureAttachmentRow | null {
  const db = opts.db ?? getDb()
  return db.select().from(captureAttachments).where(eq(captureAttachments.id, id)).get() ?? null
}
