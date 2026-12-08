/** /api/vault/canvases/:id?workspaceId=... : read, save or delete one canvas. */
import { z } from 'zod'
import {
  deleteWorkspaceCanvas,
  getWorkspaceCanvas,
  updateWorkspaceCanvas,
} from '@learning-hub/db/repos/vault'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import { pageAction, pageScope } from '../../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const patchSchema = z
  .object({ title: z.string().max(200).optional(), doc: z.unknown().optional() })
  .strict()

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  return pageAction(() => {
    const canvas = getWorkspaceCanvas(id, pageScope(req, 'content.read'))
    if (!canvas) throw new ApiError(404, 'Canvas not found')
    return Response.json({ canvas })
  })
})

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  const body = await readJson(req, patchSchema)
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.edit')
    const actor = requirePrincipal(req, { allowMember: true }).actorId
    const canvas = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const updated = updateWorkspaceCanvas(id, workspaceId, body, db)
      appendAuditEvent(db, {
        workspaceId,
        actor,
        action: 'canvas.updated',
        target: id,
        targetTitle: updated.title ?? null,
        oldValue: null,
        newValue: { title: updated.title ?? null, docChanged: body.doc !== undefined },
      })
      return updated
    })
    return Response.json({ canvas })
  })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.delete')
    const actor = requirePrincipal(req, { allowMember: true }).actorId
    withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      if (!deleteWorkspaceCanvas(id, workspaceId, db)) throw new ApiError(404, 'Canvas not found')
      appendAuditEvent(db, {
        workspaceId,
        actor,
        action: 'canvas.deleted',
        target: id,
        targetTitle: null,
        oldValue: { id },
        newValue: null,
      })
    })
    return Response.json({ deleted: true })
  })
})
