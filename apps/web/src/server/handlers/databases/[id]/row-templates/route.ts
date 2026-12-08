import { z } from 'zod'
import {
  createStoredRowTemplate,
  listStoredRowTemplates,
} from '@learning-hub/db/repos/database-templates'
import { getStoredDatabase } from '@learning-hub/db/repos/databases'
import { readJson, withRoute } from '@/lib/api'
import { databaseAction, databaseScope, entityId, cell, type DatabaseContext } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

/**
 * Row templates for one database (DBS-076). The workspace check runs first, so a
 * caller who cannot read the database cannot list or add templates on it.
 */
export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  const workspaceId = databaseScope(req)
  return databaseAction(() => {
    getStoredDatabase(id, workspaceId)
    return Response.json({ templates: listStoredRowTemplates(id) })
  })
})

export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  const workspaceId = databaseScope(req)
  const input = await readJson(
    req,
    z
      .object({
        name: z.string().trim().min(1).max(200),
        values: z.record(entityId, cell).optional(),
        body: z.array(z.record(z.string(), z.unknown())).max(500).optional(),
        isDefault: z.boolean().optional(),
      })
      .strict(),
  )
  return databaseAction(() => {
    getStoredDatabase(id, workspaceId)
    return Response.json(
      {
        template: createStoredRowTemplate(id, {
          ...input,
          values: input.values as never,
          body: input.body as never,
        }),
      },
      { status: 201 },
    )
  })
})
