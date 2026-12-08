import { z } from 'zod'
import { createStoredDatabaseRow, queryStoredDatabase } from '@learning-hub/db/repos/database-rows'
import { createStoredRowFromTemplate } from '@learning-hub/db/repos/database-templates'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { databaseAction, databaseScope, entityId, cell, type DatabaseContext } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  const q = new URL(req.url).searchParams
  const parsed = z
    .object({
      viewId: entityId.optional(),
      offset: z.coerce.number().int().min(0).default(0),
      limit: z.coerce.number().int().min(1).max(1000).default(100),
      search: z.string().max(4096).optional(),
      locale: z.enum(['en', 'ar']).default('en'),
    })
    .safeParse(
      Object.fromEntries(
        ['viewId', 'offset', 'limit', 'search', 'locale']
          .filter((k) => q.has(k))
          .map((k) => [k, q.get(k)]),
      ),
    )
  if (!parsed.success) throw new ApiError(400, 'Invalid query window')
  return databaseAction(() =>
    Response.json(queryStoredDatabase(id, databaseScope(req), parsed.data)),
  )
})
export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  const input = await readJson(
    req,
    z
      .object({
        templateId: entityId.optional(),
        title: z.string().max(4096).optional(),
        values: z.record(entityId, cell).optional(),
        markdown: z.string().max(500000).optional(),
        // The grid names itself a draft surface; every other caller commits and is validated.
        surface: z.enum(['draft', 'commit']).default('commit'),
      })
      .strict(),
  )
  return databaseAction(() =>
    Response.json(
      {
        row: input.templateId
          ? createStoredRowFromTemplate(id, databaseScope(req), input.templateId, input)
          : createStoredDatabaseRow(id, databaseScope(req), input),
      },
      { status: 201 },
    ),
  )
})
