import { z } from 'zod'
import { linkStoredMention, storedUnlinkedMentions } from '@learning-hub/db/repos/page-graph'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

type Context = { params: Promise<{ id: string }> }

/** GET /api/pages/:id/mentions?workspaceId=  text in other pages that names this page without linking it. */
export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  return pageAction(() =>
    Response.json({ mentions: storedUnlinkedMentions(id, pageScope(req, 'content.read')) }),
  )
})

/**
 * POST /api/pages/:id/mentions?workspaceId=  { blockId, index, match }  "Link it": the listed mention
 * becomes a link to this page. 409 when the source page is locked, 400 when the text moved since
 * the list was loaded.
 */
export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const body = await readJson(
    req,
    z
      .object({
        blockId: z.string().min(1).max(64),
        index: z.number().int().min(0).max(1_000_000),
        match: z.string().min(1).max(500),
      })
      .strict(),
  )
  return pageAction(() =>
    Response.json(linkStoredMention(pageScope(req, 'content.edit'), id, body)),
  )
})
