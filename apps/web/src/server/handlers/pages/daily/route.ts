import { z } from 'zod'
import { openDailyStoredPage } from '@learning-hub/db/repos/daily-notes'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import { dailyPagesInMonth } from '@learning-hub/core/pages/index'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

/**
 * /api/pages/daily (workspace scoped like every page route)
 * GET ?month=YYYY-MM  the live daily notes of that month, oldest first
 * POST { date, locale?, localTime? }  open the note for a local calendar date:
 *   returns the live page, restores a trashed one, or creates it from the
 *   daily template. `localTime` (HH:mm) is the caller's wall clock for the
 *   `{{time}}` variable; without it the server's local time is used.
 */
const schema = z
  .object({
    date: z.string().max(10),
    locale: z.string().max(35).optional(),
    localTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return pageAction(() => {
    const scope = pageScope(req, 'content.edit')
    const month = new URL(req.url).searchParams.get('month') ?? ''
    return Response.json({ pages: dailyPagesInMonth(listStoredPages(scope), scope, month) })
  })
})
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, schema)
  return pageAction(() => {
    let now = new Date()
    if (body.localTime) {
      const [h, m] = body.localTime.split(':').map(Number)
      now = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m)
    }
    const opened = openDailyStoredPage(pageScope(req, 'content.edit'), body.date, {
      now,
      locale: body.locale,
    })
    return Response.json(opened, { status: opened.created ? 201 : 200 })
  })
})
