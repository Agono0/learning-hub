/**
 * Academic year calendars (spec 24/06 ARE-081).
 *
 * GET  /api/academic-calendars - every calendar with its periods.
 * POST /api/academic-calendars - create one (version 1, first snapshot).
 *      The app ships no national calendar data: everything stored here was
 *      entered by a person (ARE-081 rule 2).
 */
import * as examDatesRepo from '@learning-hub/db/repos/exam-dates'
import { validateAcademicCalendar } from '@learning-hub/core/exam-dates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { upsertAcademicCalendarSchema } from '../exam-dates/schema'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** GET /api/academic-calendars. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ calendars: examDatesRepo.listAcademicCalendars() })
})

/** POST /api/academic-calendars { draft }. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { draft } = await readJson(req, upsertAcademicCalendarSchema)
  const violations = validateAcademicCalendar(draft)
  if (violations.length > 0) {
    return Response.json({ error: 'Invalid academic calendar', violations }, { status: 400 })
  }
  const created = examDatesRepo.createAcademicCalendar(draft)
  return Response.json(created, { status: 201 })
})
