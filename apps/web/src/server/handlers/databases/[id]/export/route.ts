import { z } from 'zod'
import { exportStoredDatabase } from '@learning-hub/db/repos/database-transfer'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, entityId, type DatabaseContext } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.export', 'row.read'],
} as const

const schema = z
  .object({
    viewId: entityId.optional(),
    rowIds: z.array(entityId).min(1).max(100).optional(),
    format: z.enum(['csv', 'markdown', 'json']),
    locale: z.enum(['en', 'ar']).default('en'),
  })
  .strict()
const EXPORT_TYPES = {
  csv: 'text/csv; charset=utf-8',
  markdown: 'text/markdown; charset=utf-8',
  json: 'application/json; charset=utf-8',
} as const
const EXPORT_EXTENSIONS = { csv: 'csv', markdown: 'md', json: 'json' } as const
export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  // Bulk egress is a different risk from reading one row: a key that may read rows is not
  // automatically allowed to take the whole database out as a file.
  requirePrincipal(req, { capability: 'content.export', allowMember: true })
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
          'content-type': EXPORT_TYPES[input.data.format],
          'content-disposition': `attachment; filename="database-${id}.${EXPORT_EXTENSIONS[input.data.format]}"`,
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
        },
      }),
  )
})
