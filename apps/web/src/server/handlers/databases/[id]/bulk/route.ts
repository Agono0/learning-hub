import { z } from 'zod'
import {
  bulkStoredRows,
  undoStoredBulk,
  listStoredDatabaseTrash,
} from '@learning-hub/db/repos/database-bulk'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, entityId, cell, type DatabaseContext } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

const change = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('cell'),
      propertyId: entityId,
      mode: z.enum(['set', 'clear', 'add', 'remove']),
      value: cell.optional(),
    })
    .strict(),
  z.object({ kind: z.literal('trash') }).strict(),
  z.object({ kind: z.literal('restore') }).strict(),
])
const schema = z.union([
  z
    .object({
      rowIds: z.array(entityId).min(1).max(100),
      change,
      fingerprint: z
        .string()
        .regex(/^[a-f0-9]{64}$/)
        .optional(),
    })
    .strict(),
  z.object({ undoToken: entityId }).strict(),
])
export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  return databaseAction(() =>
    Response.json({ rows: listStoredDatabaseTrash(id, databaseScope(req)) }),
  )
})
export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params,
    input = await readJson(req, schema)
  return databaseAction(() =>
    Response.json(
      'undoToken' in input
        ? undoStoredBulk(id, databaseScope(req), input.undoToken)
        : bulkStoredRows(
            id,
            databaseScope(req),
            { rowIds: input.rowIds, change: input.change },
            input.fingerprint,
          ),
    ),
  )
})
