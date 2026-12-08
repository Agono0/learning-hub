import { z } from 'zod'
import { mergeStoredRows, undoStoredMerge } from '@learning-hub/db/repos/database-bulk'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, entityId, type DatabaseContext } from '../../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

const schema = z.union([
  z
    .object({
      survivorId: entityId,
      absorbedIds: z.array(entityId).min(1).max(100),
      picks: z.record(entityId, entityId).optional(),
      fingerprint: z
        .string()
        .regex(/^[a-f0-9]{64}$/)
        .optional(),
    })
    .strict(),
  z.object({ undoToken: entityId }).strict(),
])
export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params,
    input = await readJson(req, schema)
  return databaseAction(() =>
    Response.json(
      'undoToken' in input
        ? undoStoredMerge(id, databaseScope(req), input.undoToken)
        : mergeStoredRows(
            id,
            databaseScope(req),
            {
              survivorId: input.survivorId,
              absorbedIds: input.absorbedIds,
              picks: input.picks,
            },
            input.fingerprint,
          ),
    ),
  )
})
