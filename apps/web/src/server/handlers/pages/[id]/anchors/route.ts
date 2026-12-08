import { storedPageAnchors } from '@learning-hub/db/repos/pages'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

type Context = { params: Promise<{ id: string }> }

/**
 * GET /api/pages/:id/anchors?workspaceId=  the headings and text blocks of a page, for the `[[Page#` link menu. Read only.
 * Headings list the first of each text (the one a link resolves to); blocks carry the id a `#^ID` link uses.
 */
export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  return pageAction(() => Response.json(storedPageAnchors(id, pageScope(req, 'content.read'))))
})
