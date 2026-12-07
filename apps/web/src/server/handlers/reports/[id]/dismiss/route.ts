/**
 * /api/reports/[id]/dismiss — the publisher closes a report without acting on it (spec 10.108
 * RCE-001.5). The subscriber is not told: a per-report reply channel is a messaging product, and this
 * surface refuses to grow one. The rule is `dismissReport` in `@learning-hub/core`.
 */
import { eq } from 'drizzle-orm'
import { dismissReport, type CardReport } from '@learning-hub/core/share/card-reports'
import { db } from '@learning-hub/db/client'
import { cardReports } from '@learning-hub/db/schema/20-shared-material-channels-lh-share-v2'
import { withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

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
  // The principal comes first: a lookup before it answers 404 to a stranger and tells them nothing
  // true about the report, and an ungated POST closes anyone's report.
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  // Closing a report is moderation of the channel the card was shared into, so it asks the
  // capability that names that authority. No scope grants `channel.moderate`, so no key holds it
  // however it was minted. The check sits before the lookup on purpose: a stranger learns nothing
  // about which report ids exist.
  requireKeyHolds(principal, 'channel.moderate')
  const row = db.select().from(cardReports).where(eq(cardReports.id, id)).get()
  if (!row) return Response.json({ error: 'not found' }, { status: 404 })
  const next = dismissReport(asReport(row), new Date().toISOString())
  db.update(cardReports)
    .set({ state: next.state, resolvedAt: next.resolvedAt })
    .where(eq(cardReports.id, id))
    .run()
  return Response.json({ ok: true, notified: false })
})
