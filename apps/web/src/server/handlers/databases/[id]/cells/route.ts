import { z } from 'zod'
import { gridWriteStored, undoGridWriteStored } from '@learning-hub/db/repos/database-grid'
import { GRID_CELL_LIMIT } from '@learning-hub/core/databases/index'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, entityId, type DatabaseContext } from '../../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

/**
 * DBS-228 batched cell write. POST without `fingerprint` is a dry run that
 * returns the plan (writes, issues, the cell count and the fingerprint);
 * POST with it commits that exact plan, and over 1000 cells also needs
 * `confirmCells` equal to the count. `{ undoToken }` reverses one earlier
 * commit as a single step. The browser sends row ids from the anchor cell
 * down and property ids from the anchor cell right.
 */
const ids = (max: number) => z.array(entityId).min(1).max(max)
const locale = z
  .object({
    decimal: z.enum(['.', ',']),
    dateOrder: z.enum(['iso', 'dmy', 'mdy']),
  })
  .strict()
const common = {
  fingerprint: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  confirmCells: z.number().int().min(0).max(GRID_CELL_LIMIT).optional(),
}
const schema = z.union([
  z
    .object({
      op: z.literal('paste'),
      text: z.string().max(512 * 1024),
      rowIds: ids(GRID_CELL_LIMIT),
      propertyIds: ids(100),
      locale: locale.optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      op: z.literal('fill'),
      direction: z.enum(['down', 'right']),
      rowIds: ids(GRID_CELL_LIMIT),
      propertyIds: ids(100),
      series: z.boolean().optional(),
      ...common,
    })
    .strict(),
  z.object({ undoToken: entityId }).strict(),
])

export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params,
    input = await readJson(req, schema)
  return databaseAction(() => {
    const scope = databaseScope(req)
    if ('undoToken' in input) return Response.json(undoGridWriteStored(id, scope, input.undoToken))
    const { fingerprint, confirmCells, ...write } = input
    return Response.json(gridWriteStored(id, scope, write, { fingerprint, confirmCells }))
  })
})
