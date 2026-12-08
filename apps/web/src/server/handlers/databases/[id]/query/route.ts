import { z } from 'zod'
import type { ViewConfig } from '@learning-hub/core/databases/index'
import { queryStoredDatabaseDraft } from '@learning-hub/db/repos/database-rows'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  databaseAction,
  databaseScope,
  entityId,
  viewConfigInput,
  type DatabaseContext,
} from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

const schema = z
  .object({
    viewId: entityId,
    config: viewConfigInput,
    offset: z.number().int().min(0).default(0),
    limit: z.number().int().min(1).max(1000).default(100),
    search: z.string().max(4096).optional(),
    locale: z.enum(['en', 'ar']).default('en'),
  })
  .strict()
/** Read-only POST keeps temporary local view filters out of shared persisted state. */
export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params,
    input = await readJson(req, schema)
  return databaseAction(() =>
    Response.json(
      queryStoredDatabaseDraft(
        id,
        // A query that arrives as a POST is still a read, so the capability is named here rather
        // than taken from the method: a key that may read rows can run it.
        databaseScope(req, 'row.read'),
        input.viewId,
        input.config as ViewConfig,
        input,
      ),
    ),
  )
})
