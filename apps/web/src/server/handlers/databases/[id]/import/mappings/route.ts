/**
 * DBS-312 import mapping memory.
 *
 * GET  /api/databases/:id/import/mappings?workspaceId=…  remembered mappings (import settings)
 * POST …  body {action:'recall', header:[…]}  what to do for a file with these columns:
 *         none, applied (with the mapping) or stale (with highlighted differences)
 * POST …  body {action:'clear', signature?}   forget one mapping, or all when omitted
 */
import { z } from 'zod'
import {
  clearDatabaseImportMappings,
  listDatabaseImportMappings,
  recallStoredMapping,
} from '@learning-hub/db/repos/database-import-mappings'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, type DatabaseContext } from '../../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

const schema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('recall'),
      header: z.array(z.string().max(512)).min(1).max(100),
    })
    .strict(),
  z
    .object({ action: z.literal('clear'), signature: z.string().min(1).max(60000).optional() })
    .strict(),
])

export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  return databaseAction(() =>
    Response.json({ mappings: listDatabaseImportMappings(id, databaseScope(req)) }),
  )
})

export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  return databaseAction(() =>
    Response.json(
      body.action === 'recall'
        ? { recall: recallStoredMapping(id, databaseScope(req), body.header) }
        : { removed: clearDatabaseImportMappings(id, databaseScope(req), body.signature) },
    ),
  )
})
