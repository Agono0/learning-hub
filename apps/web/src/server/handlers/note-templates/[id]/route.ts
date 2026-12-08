import { z } from 'zod'
import { renderStoredTemplate } from '@learning-hub/db/repos/note-system'
import { getStoredPage } from '@learning-hub/db/repos/pages'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

/**
 * /api/note-templates/:templateId (workspace scoped)
 * GET                       the template body
 * POST { date, localTime?, locale?, title, weekStart? }
 *   fill the template for a note and return { text, cursor, unknown, properties } for the editor
 *   to insert. `date` and `localTime` are the caller's local calendar day and clock, so the server
 *   never guesses a time zone. Nothing is written to any note by this call.
 */
const schema = z
  .object({
    date: z.string().max(10),
    localTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional(),
    locale: z.string().max(35).optional(),
    title: z.string().max(4096),
  })
  .strict()
type Context = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  return pageAction(() => {
    const found = getStoredPage(id, pageScope(req, 'content.read'))
    return Response.json({ page: found.page, markdown: found.markdown })
  })
})
export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  return pageAction(() => {
    const now = new Date()
    if (body.localTime) {
      const [h, m] = body.localTime.split(':').map(Number)
      now.setHours(h, m, 0, 0)
    }
    return Response.json(
      renderStoredTemplate(pageScope(req, 'content.edit'), id, {
        date: body.date,
        now,
        locale: body.locale,
        title: body.title,
      }),
    )
  })
})
