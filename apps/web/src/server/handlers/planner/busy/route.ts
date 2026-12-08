/**
 * GET /api/planner/busy?from=&to= — read-only busy time for the plan (spec 08.05, AMB-505).
 *
 * The app has no external calendar integration: nothing in `apps/web/src` imports one and there is no
 * free/busy code anywhere in the tree. The one busy source that does exist is the academic calendar a
 * person entered themselves (ARE-081), whose periods are terms, breaks and exam windows. This route
 * turns those periods into all-day busy days for the asked range so the conflict rules can name a
 * block that lands on one and move it.
 *
 * It never creates, edits or deletes a calendar event (rule 4): the only thing it does is read rows and
 * shape them. A period's name is shown because the learner typed it themselves (rule 1).
 */
import { z } from 'zod'
import { busyFromAcademicPeriods } from '@learning-hub/core/planner/conflicts'
import * as examDatesRepo from '@learning-hub/db/repos/exam-dates'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

const rangeSchema = z.object({
  from: z.string().regex(DAY_KEY, 'from must be a day key (YYYY-MM-DD)'),
  to: z.string().regex(DAY_KEY, 'to must be a day key (YYYY-MM-DD)'),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { from, to } = readQuery(req, rangeSchema)
  if (to < from) throw new ApiError(400, 'to must not be before from')

  const periods = examDatesRepo.listAcademicCalendars().flatMap((entry) =>
    entry.periods.map((period) => ({
      calendarId: entry.calendar.id,
      name: period.nameEn,
      startDate: period.startDate,
      endDate: period.endDate,
    })),
  )

  return Response.json({
    ok: true,
    from,
    to,
    source: 'academic-calendar',
    periods: busyFromAcademicPeriods(periods, from, to),
  })
})
