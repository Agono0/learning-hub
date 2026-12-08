/**
 * /api/channels/[id]/reports — flagging a shared card's error to its publisher (spec 10.108 RCE-001).
 *
 * A report names the upstream card by its source key and a short reason, and carries nothing of the
 * subscriber's own copy: their notes, edits and scheduling state are theirs, and only the upstream
 * card is the publisher's business. The publisher reads a queue grouped by card, because forty
 * subscribers flagging one wrong answer is one problem. The rules are `@learning-hub/core`'s; this
 * route stores what they approve and never decides anything itself.
 */
import { z } from 'zod'
import {
  MAX_REPORT_NOTE_LENGTH,
  REPORT_KINDS,
  fileReport,
} from '@learning-hub/core/share/card-reports'
import { db } from '@learning-hub/db/client'
import {
  publisherQueueForChannel,
  REPORT_QUEUE_PAGE_SIZE,
} from '@learning-hub/db/repos/card-reports'
import { cardReports } from '@learning-hub/db/schema/20-shared-material-channels-lh-share-v2'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const fileSchema = z.object({
  sourceKey: z.string().min(1).max(200),
  kind: z.enum(REPORT_KINDS),
  note: z.string().max(MAX_REPORT_NOTE_LENGTH).optional(),
})

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  // Who is reporting comes from the verified principal, never from a header or the payload: a
  // self-declared reporter would let one person file as another and silence their own scoping.
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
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

/** A whole number inside bounds, or the fallback when the parameter is absent or not a number. */
function bounded(raw: string | null, fallback: number, min: number, max: number): number {
  if (raw === null || raw === '') return fallback
  const value = Number(raw)
  if (!Number.isSafeInteger(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

/**
 * The publisher's queue: open reports grouped by card, busiest first (RCE-001.2). One page at a
 * time, with the channel's real open total beside it, so a channel that has been reported for years
 * still costs one page and the screen can say how much it is not showing.
 */
export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  // The queue is the publisher's view, so it reads a principal too.
  requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const url = new URL(req.url)
  const page = publisherQueueForChannel(id, {
    database: db,
    limit: bounded(url.searchParams.get('limit'), REPORT_QUEUE_PAGE_SIZE, 1, 200),
    offset: bounded(url.searchParams.get('offset'), 0, 0, 5000),
  })
  return Response.json({
    groups: page.groups,
    // `total` counts cards, `reportTotal` counts open reports: the page is a page of cards.
    total: page.total,
    reportTotal: page.reportTotal,
    limit: page.limit,
    offset: page.offset,
  })
})
