import { z } from 'zod'
import { importStoredDatabase } from '@learning-hub/db/repos/database-transfer'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, entityId, type DatabaseContext } from '../../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

const schema = z
  .object({
    source: z.string().max(512 * 1024),
    delimiter: z.enum([',', ';', '\t']).optional(),
    header: z.boolean(),
    mapping: z.array(entityId.nullable()).min(1).max(100),
    locale: z
      .object({ decimal: z.enum(['.', ',']), dateOrder: z.enum(['iso', 'dmy', 'mdy']) })
      .strict(),
    keyPropertyId: entityId.optional(),
    onDuplicate: z.enum(['skip', 'copy']),
    createOptions: z.boolean(),
    fingerprint: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
  })
  .strict()
/** Omitted fingerprint previews only. Commit requires an unchanged reviewed snapshot. */
export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const { fingerprint, ...input } = await readJson(req, schema)
  return databaseAction(() =>
    Response.json(importStoredDatabase(id, databaseScope(req), input, fingerprint)),
  )
})
