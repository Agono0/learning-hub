/**
 * /api/settings/capacity — the learner's study capacity and per-day ceilings (spec 19/03, PLN-126).
 *
 *   GET /api/settings/capacity   the stored capacity with the figures a panel states
 *   PUT /api/settings/capacity   { hours: [seven windows or null], reviewCeiling }
 *
 * Study hours are wall-clock minutes of the learner's own day, so a daylight-saving change never
 * moves them (rule 2). The review ceiling is a separate budget from the study hours (rule 3). A day
 * may have no capacity: it produces no placement and the summary names it (rule 6). Writing
 * capacity changes no planned block (rule 5).
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { capacitySummary, normalizeCapacity } from '@learning-hub/core/planner/capacity'
import { db } from '@learning-hub/db/client'
import { userSettings } from '@learning-hub/db/schema/10-ai-canvas-chat'
import { requirePrincipal } from '@/lib/auth'
import { readJson, withRoute } from '@/lib/api'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['settings.read', 'settings.write'],
} as const

const putSchema = z.object({
  hours: z.array(
    z
      .object({
        startMinute: z.number().int().min(0).max(1440),
        endMinute: z.number().int().min(0).max(1440),
      })
      .nullable(),
  ),
  reviewCeiling: z.number().int().min(1).max(500),
})

/** The settings row, created on first read like every other settings read. */
function settingsRow() {
  const [existing] = db
    .select()
    .from(userSettings)
    .where(eq(userSettings.id, 'default'))
    .limit(1)
    .all()
  if (existing) return existing
  const [created] = db.insert(userSettings).values({ id: 'default' }).returning().all()
  return created!
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.read' })
  const row = settingsRow()
  const capacity = { hours: row.studyHours, reviewCeiling: row.reviewCeiling }
  return Response.json({ ok: true, capacity, summary: capacitySummary(capacity) })
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.write' })
  const body = await readJson(req, putSchema)
  const checked = normalizeCapacity(body)
  if (!checked.ok) {
    return Response.json({ ok: false, error: checked.error }, { status: 400 })
  }
  const row = settingsRow()
  db.update(userSettings)
    .set({ studyHours: checked.capacity.hours, reviewCeiling: checked.capacity.reviewCeiling })
    .where(eq(userSettings.id, row.id))
    .run()
  return Response.json({
    ok: true,
    capacity: checked.capacity,
    summary: capacitySummary(checked.capacity),
  })
})
