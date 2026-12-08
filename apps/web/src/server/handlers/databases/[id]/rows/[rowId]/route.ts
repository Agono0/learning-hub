import { z } from 'zod'
import {
  updateStoredDatabaseCell,
  deleteStoredDatabaseRow,
} from '@learning-hub/db/repos/database-rows'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, entityId, cell } from '../../../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

type Context = { params: Promise<{ id: string; rowId: string }> }
export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id, rowId } = await ctx.params
  const input = await readJson(
    req,
    z.discriminatedUnion('action', [
      z.object({ action: z.literal('cell'), propertyId: entityId, value: cell }).strict(),
      z.object({ action: z.literal('restore') }).strict(),
    ]),
  )
  return databaseAction(() =>
    Response.json({
      row:
        input.action === 'restore'
          ? deleteStoredDatabaseRow(id, databaseScope(req), rowId, false)
          : updateStoredDatabaseCell(
              id,
              databaseScope(req),
              rowId,
              input.propertyId,
              input.value,
              undefined,
              // An inline edit from this route commits: it is the row panel and the grid's
              // single-cell write, and the row policy gate runs on it.
              'commit',
            ),
    }),
  )
})
export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  const { id, rowId } = await ctx.params
  return databaseAction(() =>
    Response.json({ row: deleteStoredDatabaseRow(id, databaseScope(req), rowId, true) }),
  )
})
