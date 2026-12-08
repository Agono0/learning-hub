import { z } from 'zod'
import {
  deleteStoredDatabaseTemplate,
  getStoredDatabaseTemplate,
  updateStoredDatabaseTemplate,
} from '@learning-hub/db/repos/database-templates'
import { canEditTemplate } from '@learning-hub/core/databases/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope } from '../../databases/route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

type TemplateContext = { params: Promise<{ templateId: string }> }

/**
 * Editing a template makes its next version and leaves every database created
 * from it alone (DBS-082 rule 1). Only the creator or an admin may edit or
 * delete one (DBS-083 rule 2).
 */
export const PATCH = withRoute(async (req: Request, ctx: TemplateContext) => {
  const { templateId } = await ctx.params
  const workspaceId = databaseScope(req)
  const principal = requirePrincipal(req)
  const patch = await readJson(
    req,
    z
      .object({
        name: z.string().trim().min(1).max(200).optional(),
        description: z.string().max(2000).nullable().optional(),
        icon: z.string().max(64).nullable().optional(),
        payload: z.record(z.string(), z.unknown()).optional(),
      })
      .strict(),
  )
  return databaseAction(() => {
    const existing = getStoredDatabaseTemplate(templateId, workspaceId)
    if (!existing) throw new ApiError(404, 'Template not found')
    if (
      !canEditTemplate(existing, {
        id: principal.actorId,
        role: principal.isOwner ? 'owner' : 'member',
      })
    ) {
      throw new ApiError(403, 'Only the creator or an admin may edit this template')
    }
    const template = updateStoredDatabaseTemplate(templateId, workspaceId, {
      ...(patch.name ? { name: patch.name } : {}),
      ...(patch.description === undefined ? {} : { description: patch.description }),
      ...(patch.icon === undefined ? {} : { icon: patch.icon }),
      ...(patch.payload ? { payload: patch.payload as never } : {}),
    })
    if (!template) throw new ApiError(404, 'Template not found')
    return Response.json({ template })
  })
})

export const DELETE = withRoute(async (req: Request, ctx: TemplateContext) => {
  const { templateId } = await ctx.params
  const workspaceId = databaseScope(req)
  const principal = requirePrincipal(req)
  return databaseAction(() => {
    const existing = getStoredDatabaseTemplate(templateId, workspaceId)
    if (!existing) throw new ApiError(404, 'Template not found')
    if (
      !canEditTemplate(existing, {
        id: principal.actorId,
        role: principal.isOwner ? 'owner' : 'member',
      })
    ) {
      throw new ApiError(403, 'Only the creator or an admin may delete this template')
    }
    deleteStoredDatabaseTemplate(templateId, workspaceId)
    return Response.json({ deleted: true })
  })
})
