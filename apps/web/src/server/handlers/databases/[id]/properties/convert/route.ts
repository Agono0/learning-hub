/**
 * Changing a property's type (DBS-064) over HTTP.
 *
 * POST { action: 'plan' | 'apply' | 'undo' }
 *   plan   what the conversion would do: the kind, the rows it changes, the cells it cannot read and
 *          samples of before and after. Nothing is written.
 *   apply  writes the conversion, refusing a lossy one until the author confirms it, and keeps the
 *          rule's undo entry.
 *   undo   restores the property and its cells, refusing after thirty days or after a later edit.
 */
import { z } from 'zod'
import { PROPERTY_TYPES } from '@learning-hub/core/databases/index'
import {
  applyStoredConversion,
  planStoredConversion,
  undoStoredConversion,
} from '@learning-hub/db/repos/database-convert'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, entityId, type DatabaseContext } from '../../../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

const schema = z.discriminatedUnion('action', [
  z
    .object({ action: z.literal('plan'), propertyId: entityId, toType: z.enum(PROPERTY_TYPES) })
    .strict(),
  z
    .object({
      action: z.literal('apply'),
      propertyId: entityId,
      toType: z.enum(PROPERTY_TYPES),
      confirmLoss: z.boolean().optional(),
    })
    .strict(),
  z.object({ action: z.literal('undo'), conversionId: entityId.optional() }).strict(),
])

export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = databaseScope(req)
  const input = await readJson(req, schema)
  return databaseAction(() => {
    if (input.action === 'plan') {
      return Response.json({
        plan: planStoredConversion({
          databaseId: id,
          workspaceId,
          propertyId: input.propertyId,
          toType: input.toType,
        }),
      })
    }
    if (input.action === 'apply') {
      const result = applyStoredConversion({
        databaseId: id,
        workspaceId,
        propertyId: input.propertyId,
        toType: input.toType,
        now: Date.now(),
        confirmLoss: input.confirmLoss,
      })
      return Response.json({ undo: result.undo })
    }
    const undone = undoStoredConversion({
      databaseId: id,
      workspaceId,
      conversionId: input.conversionId,
      now: Date.now(),
    })
    return Response.json({ undone: undone?.undone ?? null })
  })
})
