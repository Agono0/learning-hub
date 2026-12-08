import { z } from 'zod'
import {
  deleteStoredRowTemplate,
  updateStoredRowTemplate,
} from '@learning-hub/db/repos/database-templates'
import { getStoredDatabase } from '@learning-hub/db/repos/databases'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { databaseAction, databaseScope, entityId, cell } from '../../../route'

export const access = { public: false, scope: 'workspace-member', capability: 'row.write' } as const

type RowTemplateContext = { params: Promise<{ id: string; templateId: string }> }

export const PATCH = withRoute(async (req: Request, ctx: RowTemplateContext) => {
  const { id, templateId } = await ctx.params
  const workspaceId = databaseScope(req)
  const patch = await readJson(
    req,
    z
      .object({
        name: z.string().trim().min(1).max(200).optional(),
        values: z.record(entityId, cell).optional(),
        body: z.array(z.record(z.string(), z.unknown())).max(500).optional(),
        isDefault: z.boolean().optional(),
        position: z.string().max(200).optional(),
      })
      .strict(),
  )
  return databaseAction(() => {
    getStoredDatabase(id, workspaceId)
    const template = updateStoredRowTemplate(templateId, id, {
      ...patch,
      values: patch.values as never,
      body: patch.body as never,
    })
    if (!template) throw new ApiError(404, 'Row template not found')
    return Response.json({ template })
  })
})

export const DELETE = withRoute(async (req: Request, ctx: RowTemplateContext) => {
  const { id, templateId } = await ctx.params
  const workspaceId = databaseScope(req)
  return databaseAction(() => {
    getStoredDatabase(id, workspaceId)
    if (!deleteStoredRowTemplate(templateId, id)) throw new ApiError(404, 'Row template not found')
    return Response.json({ deleted: true })
  })
})
