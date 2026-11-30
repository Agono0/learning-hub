import { z } from 'zod'
import { changeStoredPageTree, getStoredPage, updateStoredPage } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../route'
const patch = z
  .object({
    title: z.string().max(4096).optional(),
    icon: z.string().max(16).nullable().optional(),
    locked: z.boolean().optional(),
    width: z.number().int().min(480).max(1200).nullable().optional(),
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
  return pageAction(() => Response.json({ page: updateStoredPage(id, pageScope(req), body) }))
})
export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  return pageAction(() =>
    Response.json(changeStoredPageTree(id, pageScope(req), { kind: 'trash' })),
  )
})
