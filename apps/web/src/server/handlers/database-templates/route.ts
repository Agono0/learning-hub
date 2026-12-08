import { z } from 'zod'
import {
  createTemplateFromDatabase,
  listStoredDatabaseTemplates,
} from '@learning-hub/db/repos/database-templates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, entityId } from '../databases/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

/** Workspace templates (DBS-075, DBS-081). */
export const GET = withRoute(async (req: Request) => {
  const workspaceId = databaseScope(req)
  return databaseAction(() =>
    Response.json({ templates: listStoredDatabaseTemplates(workspaceId) }),
  )
})

/** Snapshots a database into a template. The source's rows are copied only when asked (DBS-075 rule 1). */
export const POST = withRoute(async (req: Request) => {
  const workspaceId = databaseScope(req)
  const principal = requirePrincipal(req)
  const input = await readJson(
    req,
    z
      .object({
        databaseId: entityId,
        name: z.string().trim().min(1).max(200),
        description: z.string().max(2000).optional(),
        icon: z.string().max(64).optional(),
        includeStarterRows: z.boolean().optional(),
      })
      .strict(),
  )
  return databaseAction(() => {
    const template = createTemplateFromDatabase(input.databaseId, workspaceId, {
      name: input.name,
      ...(input.description ? { description: input.description } : {}),
      ...(input.icon ? { icon: input.icon } : {}),
      includeStarterRows: input.includeStarterRows === true,
      createdBy: principal.actorId,
    })
    return Response.json({ template }, { status: 201 })
  })
})
