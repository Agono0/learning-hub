import { z } from 'zod'
import { getStoredDatabase, mutateStoredDatabase } from '@learning-hub/db/repos/databases'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, name, type DatabaseContext } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  return databaseAction(() => {
    const database = getStoredDatabase(id, databaseScope(req))
    // Rows are served only through the bounded query endpoint.
    return Response.json({
      database: { ...database, rows: [] },
      rowCount: database.rows.filter((r) => r.deletedAt === null).length,
    })
  })
})
export const PATCH = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const input = await readJson(req, z.object({ title: name }).strict())
  return databaseAction(() =>
    Response.json({
      database: {
        ...mutateStoredDatabase(id, databaseScope(req), (state) => ({
          ...state,
          title: input.title,
        })),
        rows: [],
      },
    }),
  )
})
