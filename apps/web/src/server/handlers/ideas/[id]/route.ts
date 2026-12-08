/**
 * /api/ideas/[id] — read (with links), update (stage / promote-to-project /
 * incubator resurface), delete.
 */
import { z } from 'zod'
import { deleteIdea, getIdeaDetail, updateIdea } from '@learning-hub/db/repos/ideas'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireRowInCallerWorkspace } from '@/server/row-workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const patchIdeaSchema = z.object({
  title: z.string().optional(),
  content: z.string().optional(),
  stage: z.enum(['seed', 'growing', 'validated', 'project']).optional(),
  tags: z.array(z.string()).optional(),
  resurface: z.boolean().optional(),
  promote: z.boolean().optional(),
})

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const ideaId = Number(id)
  const detail = getIdeaDetail(ideaId)
  if (!detail) return Response.json({ error: 'not found' }, { status: 404 })
  requireRowInCallerWorkspace(detail.idea.workspaceId, principal.workspaceId)
  return Response.json(detail)
})

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const ideaId = Number(id)
  const body = await readJson(req, patchIdeaSchema)

  const existing = getIdeaDetail(ideaId)
  if (!existing) return Response.json({ error: 'not found' }, { status: 404 })
  requireRowInCallerWorkspace(existing.idea.workspaceId, principal.workspaceId)
  const result = updateIdea(ideaId, body)
  if (!result.idea) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({ ok: true, idea: result.idea, project: result.project })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await ctx.params
  const ideaId = Number(id)
  // Honest result: 404 when nothing was deleted (headless server parity).
  const existing = getIdeaDetail(ideaId)
  if (!existing) return Response.json({ error: 'not found' }, { status: 404 })
  requireRowInCallerWorkspace(existing.idea.workspaceId, principal.workspaceId)
  const ok = deleteIdea(ideaId)
  if (!ok) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({ ok: true })
})
