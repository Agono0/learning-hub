import { z } from 'zod'
import {
  appendPageAudit,
  changeStoredPageTree,
  getStoredPage,
  updateStoredPage,
} from '@learning-hub/db'
import { auditActionFor } from '@learning-hub/core/pages/audit'
import { readJson, withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../route'
const patch = z
  .object({
    title: z.string().max(4096).optional(),
    icon: z.string().max(16).nullable().optional(),
    locked: z.boolean().optional(),
    markdown: z.string().max(500000).optional(),
  })
  .strict()
type Context = { params: Promise<{ id: string }> }
export const GET = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  return pageAction(() => Response.json(getStoredPage(id, pageScope(req))))
})
export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params,
    body = await readJson(req, patch)
  return pageAction(() => {
    const workspaceId = pageScope(req)
    const page = updateStoredPage(id, workspaceId, body)
    // The log records what the change was, not what a later diff guesses it was.
    appendPageAudit({
      workspaceId,
      pageId: id,
      action: auditActionFor(body),
      detail: body.title ?? Object.keys(body).join(', '),
    })
    return Response.json({ page })
  })
})
export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  return pageAction(() => {
    const workspaceId = pageScope(req)
    const result = changeStoredPageTree(id, workspaceId, { kind: 'trash' })
    appendPageAudit({ workspaceId, pageId: id, action: 'trash' })
    return Response.json(result)
  })
})
