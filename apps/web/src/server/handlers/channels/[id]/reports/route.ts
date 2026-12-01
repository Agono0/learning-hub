/**
 * /api/channels/[id]/reports — flagging a shared card's error to its publisher (spec 10.108 RCE-001).
 *
 * A report names the upstream card by its source key and a short reason, and carries nothing of the
 * subscriber's own copy: their notes, edits and scheduling state are theirs, and only the upstream
 * card is the publisher's business. The publisher reads a queue grouped by card, because forty
 * subscribers flagging one wrong answer is one problem.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import {
  REPORT_KINDS,
  groupOpenReports,
  type CardReport,
} from '@learning-hub/core/share-channels/card-reports'
import { cardReports, db } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/**
 * The reporter as the publisher sees them: a stable handle, never the identity behind it, because the
 * queue needs counts and grouping, not a list of who complained (RCE-001.2).
 */
const reporterHandle = async (actorId: string) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(actorId))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16)
}

const fileSchema = z.object({
  sourceKey: z.string().min(1).max(200),
  kind: z.enum(REPORT_KINDS),
  note: z.string().max(500).optional(),
})

const asReport = (row: typeof cardReports.$inferSelect): CardReport => ({
  id: row.id,
  channelId: row.channelId,
  sourceKey: row.sourceKey,
  reporter: row.reporter,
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
  const reporter = await reporterHandle(principal.actorId)
  const row = db
    .insert(cardReports)
    .values({
      channelId: id,
      sourceKey: body.sourceKey,
      reporter,
      kind: body.kind,
      note: body.note ?? null,
      state: 'open',
      createdAt: new Date().toISOString(),
    })
    .returning()
    .all()[0]!
  return Response.json({ ok: true, report: asReport(row) })
})

/** The publisher's queue: open reports grouped by card, busiest first (RCE-001.2). */
export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  // The queue is the publisher's view, so it reads a principal too.
  requirePrincipal(req)
  const { id } = await ctx.params
  const rows = db.select().from(cardReports).where(eq(cardReports.channelId, id)).all()
  return Response.json({ groups: groupOpenReports(rows.map(asReport)) })
})
