import { z } from 'zod'
import { exportStoredDatabase } from '@learning-hub/db'
import { ApiError, withRoute } from '@/lib/api'
import { databaseAction, databaseScope, entityId, type DatabaseContext } from '../../route'
const schema = z
  .object({
    viewId: entityId.optional(),
    rowIds: z.array(entityId).min(1).max(100).optional(),
    format: z.enum(['csv', 'markdown']),
    locale: z.enum(['en', 'ar']).default('en'),
  })
  .strict()
export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  const params = new URL(req.url).searchParams
  params.delete('workspaceId')
  const rowIds = params.getAll('rowId')
  params.delete('rowId')
  const input = schema.safeParse({
    ...Object.fromEntries(params),
    ...(rowIds.length ? { rowIds } : {}),
  })
  if (!input.success) throw new ApiError(400, 'Invalid export options')
  return databaseAction(
    () =>
      new Response(exportStoredDatabase(id, databaseScope(req), input.data), {
        headers: {
          'content-type':
            input.data.format === 'csv'
              ? 'text/csv; charset=utf-8'
              : 'text/markdown; charset=utf-8',
          'content-disposition': `attachment; filename="database-${id}.${input.data.format === 'csv' ? 'csv' : 'md'}"`,
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
        },
      }),
  )
})
