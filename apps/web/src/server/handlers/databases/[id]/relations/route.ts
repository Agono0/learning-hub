/**
 * /api/databases/[id]/relations (DBS-120 rules 4 to 6): the write side of a relation column.
 *
 * GET  ?propertyId=&targetRowId=        -> { sources: string[] }, the rows that point at the
 *                                          target through that relation property.
 * POST { propertyId, rowId, danglingId, replacement }
 *                                        -> { value: string[] }, the repaired cell. A null
 *                                          replacement drops the broken reference; a row id
 *                                          points it at a live row.
 *
 * Both are workspace-scoped by `databaseScope`, and the repair goes through the ordinary cell
 * write, so it inherits the grid's validation and history rather than adding a second path.
 */
import { z } from 'zod'
import { relationSourcesFor, repairStoredRelation } from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { databaseAction, databaseScope, entityId, type DatabaseContext } from '../../route'

export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  const q = new URL(req.url).searchParams
  const propertyId = q.get('propertyId')
  const targetRowId = q.get('targetRowId')
  if (!propertyId || !targetRowId) throw new ApiError(400, 'propertyId and targetRowId are required')
  return databaseAction(() =>
    Response.json({
      sources: relationSourcesFor({
        databaseId: id,
        workspaceId: databaseScope(req),
        propertyId,
        targetRowId,
      }),
    }),
  )
})

export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  const input = await readJson(
    req,
    z
      .object({
        propertyId: entityId,
        rowId: entityId,
        danglingId: z.string().min(1).max(80),
        replacement: entityId.nullable(),
      })
      .strict(),
  )
  return databaseAction(() =>
    Response.json({
      value: repairStoredRelation({
        databaseId: id,
        workspaceId: databaseScope(req),
        rowId: input.rowId,
        propertyId: input.propertyId,
        danglingId: input.danglingId,
        replacement: input.replacement,
      }),
    }),
  )
})
