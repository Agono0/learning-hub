import { z } from 'zod'
import { changeStoredView } from '@learning-hub/db/repos/database-views'
import type { DatabaseView } from '@learning-hub/core/databases/index'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  databaseAction,
  databaseScope,
  entityId,
  name,
  viewConfigInput,
  type DatabaseContext,
} from '../../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

const layout = z.enum([
  'table',
  'board',
  'list',
  'gallery',
  'calendar',
  'timeline',
  'chart',
  'feed',
  'form',
])
const view = z
  .object({
    id: entityId,
    name,
    layout,
    position: z.string().max(100),
    config: viewConfigInput,
  })
  .strict()
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('add'), name, layout, groupBy: entityId.optional() }).strict(),
  z.object({ action: z.literal('update'), view }).strict(),
  z.object({ action: z.literal('duplicate'), id: entityId }).strict(),
  z.object({ action: z.literal('delete'), id: entityId }).strict(),
  z.object({ action: z.literal('default'), id: entityId }).strict(),
  z
    .object({ action: z.literal('convert'), id: entityId, layout, groupBy: entityId.optional() })
    .strict(),
])
export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const input = await readJson(req, schema)
  // Recursive filter grammar is bounded and checked by core before persistence.
  return databaseAction(() =>
    Response.json({
      database: {
        ...changeStoredView(
          id,
          databaseScope(req),
          input as
            Exclude<typeof input, { action: 'update' }> | { action: 'update'; view: DatabaseView },
        ),
        rows: [],
      },
    }),
  )
})
