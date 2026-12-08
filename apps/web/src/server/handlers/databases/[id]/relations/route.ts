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
import {
  relationSourcesFor,
  repairStoredRelation,
  setStoredRelation,
} from '@learning-hub/db/repos/database-relations'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { databaseAction, databaseScope, entityId, type DatabaseContext } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  // The principal first: an anonymous caller is refused (401) before any parameter is judged.
  const workspaceId = databaseScope(req)
  const { id } = await ctx.params
  const q = new URL(req.url).searchParams
  const propertyId = q.get('propertyId')
  const targetRowId = q.get('targetRowId')
  if (!propertyId || !targetRowId)
    throw new ApiError(400, 'propertyId and targetRowId are required')
  return databaseAction(() =>
    Response.json({
      sources: relationSourcesFor({
        databaseId: id,
        workspaceId,
        propertyId,
        targetRowId,
      }),
    }),
  )
})

export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const workspaceId = databaseScope(req)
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
        workspaceId,
        rowId: input.rowId,
        propertyId: input.propertyId,
        danglingId: input.danglingId,
        replacement: input.replacement,
      }),
    }),
  )
})

export const PUT = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const workspaceId = databaseScope(req)
  const { id } = await ctx.params
  const input = await readJson(
    req,
    z
      .object({
        propertyId: entityId,
        rowId: entityId,
        targetIds: z.array(entityId).max(100),
      })
      .strict(),
  )
  return databaseAction(() => {
    try {
      return Response.json({
        value: setStoredRelation({
          databaseId: id,
          workspaceId,
          rowId: input.rowId,
          propertyId: input.propertyId,
          targetIds: input.targetIds,
        }),
      })
    } catch (error) {
      // A target that is not a live row of the target database is refused, never saved dangling.
      const message = error instanceof Error ? error.message : ''
      if (message.startsWith('not_a_live_row:'))
        throw new ApiError(400, 'A relation can only point at a live row', {
          code: 'not_a_live_row',
          ids: message.slice('not_a_live_row:'.length).split(','),
        })
      throw error
    }
  })
})
