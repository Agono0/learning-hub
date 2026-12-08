import { storedOutgoingLinks } from '@learning-hub/db/repos/page-graph'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

type Context = { params: Promise<{ id: string }> }

/** GET /api/pages/:id/links?workspaceId=  links written in this page, resolved or not, with embeds flagged. */
export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  return pageAction(() =>
    Response.json({ links: storedOutgoingLinks(id, pageScope(req, 'content.read')) }),
  )
})
