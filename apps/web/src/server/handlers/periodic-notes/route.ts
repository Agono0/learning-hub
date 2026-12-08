import { z } from 'zod'
import {
  getWeekStart,
  listPeriodicStoredPages,
  openPeriodicStoredPage,
  setWeekStart,
} from '@learning-hub/db/repos/note-system'
import {
  PERIODIC_KINDS,
  WEEK_STARTS,
  periodKeyFor,
  periodNeighbours,
  requirePeriodKey,
} from '@learning-hub/core/note-system/index'
import { isDailyDate } from '@learning-hub/core/pages/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

/**
 * /api/periodic-notes (workspace scoped): weekly, monthly, quarterly and yearly notes.
 * GET ?kind=weekly[&date=YYYY-MM-DD]  the live notes of that kind (newest first), the week start,
 *                                     and, when `date` is given, the key and neighbours of its period
 * POST { kind, key? | date?, locale?, localTime? }
 *                                     open the note for a period (by key, or by the local date it
 *                                     holds): the live page, a restored trashed one, or a new page
 *                                     from the template of that kind
 * PUT { weekStart }                   monday, sunday or saturday; existing notes keep their keys
 */
const open = z
  .object({
    kind: z.enum(PERIODIC_KINDS),
    key: z.string().max(16).optional(),
    date: z.string().max(10).optional(),
    locale: z.string().max(35).optional(),
    localTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) =>
  pageAction(() => {
    const scope = pageScope(req, 'content.edit')
    const url = new URL(req.url)
    const kind = z.enum(PERIODIC_KINDS).safeParse(url.searchParams.get('kind'))
    if (!kind.success) throw new ApiError(400, 'kind must be weekly, monthly, quarterly or yearly')
    const weekStart = getWeekStart(scope)
    const date = url.searchParams.get('date')
    let period: { key: string; previous: string; next: string } | null = null
    if (date !== null) {
      if (!isDailyDate(date)) throw new ApiError(400, 'date must be YYYY-MM-DD')
      const key = periodKeyFor(kind.data, date, weekStart)
      period = { key, ...periodNeighbours(kind.data, key, weekStart) }
    }
    return Response.json({
      pages: listPeriodicStoredPages(scope, kind.data),
      weekStart,
      weekStarts: WEEK_STARTS,
      period,
    })
  }),
)
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, open)
  return pageAction(() => {
    const scope = pageScope(req, 'content.edit')
    const weekStart = getWeekStart(scope)
    let key = body.key
    if (key === undefined) {
      if (!body.date || !isDailyDate(body.date))
        throw new ApiError(400, 'A key or a date is required')
      key = periodKeyFor(body.kind, body.date, weekStart)
    }
    requirePeriodKey(body.kind, key, weekStart)
    const now = new Date()
    if (body.localTime) {
      const [h, m] = body.localTime.split(':').map(Number)
      now.setHours(h, m, 0, 0)
    }
    const opened = openPeriodicStoredPage(scope, body.kind, key, {
      now,
      locale: body.locale,
      date: body.date,
    })
    return Response.json(opened, { status: opened.created ? 201 : 200 })
  })
})
export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, z.object({ weekStart: z.enum(WEEK_STARTS) }).strict())
  return pageAction(() =>
    Response.json({ weekStart: setWeekStart(pageScope(req, 'content.edit'), body.weekStart) }),
  )
})
