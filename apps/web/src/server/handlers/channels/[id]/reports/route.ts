/**
 * /api/channels/[id]/reports — flagging a shared card's error to its publisher (spec 10.108 RCE-001).
 *
 * A report names the upstream card by its source key and a short reason, and carries nothing of the
 * subscriber's own copy: their notes, edits and scheduling state are theirs, and only the upstream
 * card is the publisher's business. The publisher reads a queue grouped by card, because forty
 * subscribers flagging one wrong answer is one problem. The rules are `@learning-hub/core`'s; this
 * route stores what they approve and never decides anything itself.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import {
  MAX_REPORT_NOTE_LENGTH,
  REPORT_KINDS,
  fileReport,
  publisherQueue,
  type CardReport,
} from '@learning-hub/core/share/card-reports'
import { db } from '@learning-hub/db/client'
import { cardReports } from '@learning-hub/db/schema/20-shared-material-channels-lh-share-v2'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const fileSchema = z.object({
  sourceKey: z.string().min(1).max(200),
  kind: z.enum(REPORT_KINDS),
  note: z.string().max(MAX_REPORT_NOTE_LENGTH).optional(),
})

const asReport = (row: typeof cardReports.$inferSelect): CardReport => ({
  id: row.id,
  channelId: row.channelId,
  sourceKey: row.sourceKey,
  reporterUserId: row.reporterUserId,
  kind: row.kind as CardReport['kind'],
  note: row.note,
  state: row.state as CardReport['state'],
  createdAt: row.createdAt,
  resolvedAt: row.resolvedAt,
})

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  // Who is reporting comes from the verified principal, never from a header or the payload: a
  // self-declared reporter would let one person file as another and silence their own scoping.
  const principal = requirePrincipal(req)
  const body = await readJson(req, fileSchema)
  const now = new Date().toISOString()
  const filed = fileReport({
    channelId: id,
    sourceKey: body.sourceKey,
    reporterUserId: principal.actorId,
    kind: body.kind,
    note: body.note ?? null,
    now,
    id: crypto.randomUUID(),
  })
  if (!filed.ok) return Response.json({ error: filed.error }, { status: 400 })
  db.insert(cardReports).values(filed.report).run()
  return Response.json({ ok: true, report: filed.report })
})

/** The publisher's queue: open reports grouped by card, busiest first (RCE-001.2). */
export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  // The queue is the publisher's view, so it reads a principal too.
  requirePrincipal(req)
  const { id } = await ctx.params
  const rows = db.select().from(cardReports).where(eq(cardReports.channelId, id)).all()
  return Response.json({ groups: publisherQueue(rows.map(asReport)) })
})
