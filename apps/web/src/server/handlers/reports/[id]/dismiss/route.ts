/**
 * /api/reports/[id]/dismiss — the publisher closes a report without acting on it (spec 10.108
 * RCE-001.5). The subscriber is not told: a per-report reply channel is a messaging product, and this
 * surface refuses to grow one.
 */
import { eq } from 'drizzle-orm'
import { cardReports, db } from '@learning-hub/db'
import { withRoute } from '@/lib/api'

export const POST = withRoute(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  const reportId = Number.parseInt(id, 10)
  if (!Number.isFinite(reportId) || reportId <= 0) {
    return Response.json({ error: 'bad id' }, { status: 400 })
  }
  const row = db.select().from(cardReports).where(eq(cardReports.id, reportId)).get()
  if (!row) return Response.json({ error: 'not found' }, { status: 404 })
  db.update(cardReports)
    .set({ state: 'dismissed', resolvedAt: new Date().toISOString() })
    .where(eq(cardReports.id, reportId))
    .run()
  return Response.json({ ok: true, notified: false })
})
