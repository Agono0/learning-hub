/**
 * Page slugs (spec 04 PGS-364 to PGS-366).
 *
 * GET  /api/pages/[id]/slug?workspaceId=   the live slug and the redirects behind it
 * PUT  /api/pages/[id]/slug?workspaceId=   { slug?: string | null }  set it, or take one from the title
 */
import { z } from 'zod'
import { listStoredPageSlugs, setStoredPageSlug } from '@learning-hub/db/repos/page-slugs'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const body = z.object({ slug: z.string().max(80).nullable().optional() }).strict()
type Context = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  pageScope(req, 'content.read')
  return Response.json({ slugs: listStoredPageSlugs(id) })
})

export const PUT = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.edit')
  const { slug } = await readJson(req, body)
  const result = setStoredPageSlug(id, workspaceId, slug ?? null)
  return Response.json({ ...result, slugs: listStoredPageSlugs(id) })
})
