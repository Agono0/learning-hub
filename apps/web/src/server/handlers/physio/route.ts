import { calendarDay } from '@/lib/query-params'
import { z } from 'zod'
import {
  PHYSIO_FIELDS,
  PHYSIO_LIMITS,
  PHYSIO_NOTES_MAX_LENGTH,
  physioDateError,
} from '@learning-hub/core/physio'
import { dayKey } from '@learning-hub/core/streaks'
import { deletePhysioLog, getPhysioInsights, upsertPhysioLog } from '@learning-hub/db/repos/physio'
import { jsonError, readJson, tzOffsetSchema, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

/** GET /api/physio?bedtime=23&history=200: history (default 120 rows) + correlation insights from real data. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const bedtimeHour = Number.parseInt(url.searchParams.get('bedtime') ?? '23', 10)
  // `history` pages the table without changing the insights, which always use the latest 120 days.
  const asked = Number.parseInt(url.searchParams.get('history') ?? '', 10)
  const historyLimit = Number.isFinite(asked) ? Math.min(Math.max(asked, 1), 2000) : undefined
  const result = getPhysioInsights({ bedtimeHour, historyLimit })
  return Response.json(result)
})

/** A nullable, optional number held to the shared range for one field. */
const limited = (field: keyof typeof PHYSIO_LIMITS) => {
  const lim = PHYSIO_LIMITS[field]
  const base = z.number().min(lim.min).max(lim.max)
  return (lim.int ? base.int() : base).nullable().optional()
}

const physioPostSchema = z
  .object({
    date: calendarDay.optional(),
    sleepHours: limited('sleepHours'),
    sleepQuality: limited('sleepQuality'),
    exerciseMinutes: limited('exerciseMinutes'),
    exerciseHoursAfterLearning: limited('exerciseHoursAfterLearning'),
    caffeineCutoffHour: limited('caffeineCutoffHour'),
    arousal: limited('arousal'),
    notes: z.string().max(PHYSIO_NOTES_MAX_LENGTH).nullable().optional(),
    clear: z.array(z.enum(PHYSIO_FIELDS)).default([]),
    tzOffset: tzOffsetSchema,
  })
  .superRefine((body, ctx) => {
    if (body.date) {
      const problem = physioDateError(body.date, dayKey(new Date(), body.tzOffset))
      if (problem) ctx.addIssue({ code: 'custom', path: ['date'], message: problem })
    }
    for (const field of body.clear) {
      const value = body[field]
      if (value !== null && value !== undefined && value !== '') {
        ctx.addIssue({
          code: 'custom',
          path: ['clear'],
          message: `${field} cannot be set and cleared in the same save`,
        })
      }
    }
  })

/**
 * POST /api/physio { date?, sleepHours?, sleepQuality?, exerciseMinutes?, exerciseHoursAfterLearning?,
 * caffeineCutoffHour?, arousal?, notes?, clear?, tzOffset? }
 * Out-of-range values, a future date or a field both set and cleared answer 400.
 * A null or missing value leaves the stored field unchanged; `clear` lists fields to empty.
 */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, physioPostSchema)
  const { log, created } = upsertPhysioLog(body)
  return Response.json({ log, created }, { status: created ? 201 : 200 })
})

/**
 * DELETE /api/physio?date=YYYY-MM-DD: remove that day's log (200 {deleted:true,date},
 * 404 when there is none, 400 for a missing or invalid date).
 */
export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const date = calendarDay.safeParse(new URL(req.url).searchParams.get('date'))
  if (!date.success) return jsonError(400, 'date must be a valid YYYY-MM-DD day.')
  if (!deletePhysioLog(date.data)) return jsonError(404, 'No log for that date.')
  return Response.json({ deleted: true, date: date.data })
})
