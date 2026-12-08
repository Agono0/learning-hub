import { z } from 'zod'
import type { ViewConfig } from '@learning-hub/core/databases/index'
import { queryStoredCalendar } from '@learning-hub/db/repos/database-calendar'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  databaseAction,
  databaseScope,
  entityId,
  viewConfigInput,
  type DatabaseContext,
} from '../../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

const schema = z
  .object({
    viewId: entityId,
    config: viewConfigInput.optional(),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timeZone: z.string().min(1).max(100),
    locale: z.enum(['en', 'ar']).default('en'),
    search: z.string().max(4096).optional(),
  })
  .strict()
/** Read-only POST accepts device-local draft filters without saving shared settings. */
export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params,
    input = await readJson(req, schema)
  return databaseAction(() =>
    Response.json(
      queryStoredCalendar(
        id,
        databaseScope(req),
        input.viewId,
        input.config as ViewConfig | undefined,
        input,
      ),
    ),
  )
})
