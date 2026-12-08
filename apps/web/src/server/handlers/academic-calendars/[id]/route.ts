/**
 * One academic calendar (spec 24/06 ARE-081).
 *
 * GET    /api/academic-calendars/[id] - the calendar, its periods and its
 *        stored versions.
 * PATCH  /api/academic-calendars/[id] - save an edit; the version bumps and a
 *        new snapshot is written, so plans anchored to older versions survive
 *        (ARE-081 rule 4).
 * DELETE /api/academic-calendars/[id] - remove it with its periods and
 *        versions.
 */
import * as examDatesRepo from '@learning-hub/db/repos/exam-dates'
import { validateAcademicCalendar } from '@learning-hub/core/exam-dates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { routeId, type IdContext } from '../../exam-dates/_shared'
import { upsertAcademicCalendarSchema } from '../../exam-dates/schema'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

/** GET /api/academic-calendars/[id]. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.read' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const found = examDatesRepo.getAcademicCalendar(id)
  if (!found) return Response.json({ error: 'Academic calendar not found' }, { status: 404 })
  return Response.json({
    ...found,
    versions: examDatesRepo.listAcademicCalendarVersions(id),
  })
})

/** PATCH /api/academic-calendars/[id] { draft }. */
export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const { draft } = await readJson(req, upsertAcademicCalendarSchema)
  const violations = validateAcademicCalendar(draft)
  if (violations.length > 0) {
    return Response.json({ error: 'Invalid academic calendar', violations }, { status: 400 })
  }
  const updated = examDatesRepo.updateAcademicCalendar(id, draft)
  if (!updated) return Response.json({ error: 'Academic calendar not found' }, { status: 404 })
  return Response.json(updated)
})

/** DELETE /api/academic-calendars/[id]. */
export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  if (!examDatesRepo.deleteAcademicCalendar(id)) {
    return Response.json({ error: 'Academic calendar not found' }, { status: 404 })
  }
  return Response.json({ deleted: true })
})
