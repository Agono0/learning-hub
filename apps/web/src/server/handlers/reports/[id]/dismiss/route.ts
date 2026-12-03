/**
 * /api/reports/[id]/dismiss — the publisher closes a report without acting on it (spec 10.108
 * RCE-001.5). The subscriber is not told: a per-report reply channel is a messaging product, and this
 * surface refuses to grow one. The rule is `dismissReport` in `@learning-hub/core`.
 */
import { eq } from 'drizzle-orm'
import { dismissReport, type CardReport } from '@learning-hub/core/share/card-reports'
import { cardReports, db } from '@learning-hub/db'
import { withRoute } from '@/lib/api'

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

export const POST = withRoute(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  const row = db.select().from(cardReports).where(eq(cardReports.id, id)).get()
  if (!row) return Response.json({ error: 'not found' }, { status: 404 })
  const next = dismissReport(asReport(row), new Date().toISOString())
  db.update(cardReports)
    .set({ state: next.state, resolvedAt: next.resolvedAt })
    .where(eq(cardReports.id, id))
    .run()
  return Response.json({ ok: true, notified: false })
})
