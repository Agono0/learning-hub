import { z } from 'zod'
import { databaseLockLevel, setDatabaseLock } from '@learning-hub/db/repos/databases'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, type DatabaseContext } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

/** GET /api/databases/[id]/lock?workspaceId= - the level this database is held at (DBS-090). */
export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = databaseScope(req)
  return databaseAction(() =>
    Response.json({ lock: { level: databaseLockLevel(id, workspaceId) } }),
  )
})

const schema = z.object({ level: z.enum(['open', 'structure', 'full']) }).strict()

/** POST /api/databases/[id]/lock?workspaceId= { level } - the owner sets it. */
export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = databaseScope(req)
  const input = await readJson(req, schema)
  return databaseAction(() =>
    Response.json({ lock: setDatabaseLock({ databaseId: id, workspaceId, level: input.level }) }),
  )
})
