import { z } from 'zod'
import { changeStoredProperty } from '@learning-hub/db/repos/databases'
import { PROPERTY_TYPES } from '@learning-hub/core/databases/index'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  databaseAction,
  databaseScope,
  entityId,
  name,
  propertyConfig,
  type DatabaseContext,
} from '../../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

const schema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('add'),
      name,
      type: z.enum(PROPERTY_TYPES),
      config: propertyConfig.optional(),
    })
    .strict(),
  z.object({ action: z.literal('rename'), id: entityId, name }).strict(),
  z.object({ action: z.literal('configure'), id: entityId, config: propertyConfig }).strict(),
  z.object({ action: z.literal('reorder'), ids: z.array(entityId).max(100) }).strict(),
  z.object({ action: z.literal('trash'), id: entityId }).strict(),
  z.object({ action: z.literal('restore'), id: entityId }).strict(),
])
export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const input = await readJson(req, schema)
  return databaseAction(() =>
    Response.json({
      database: { ...changeStoredProperty(id, databaseScope(req), input), rows: [] },
    }),
  )
})
