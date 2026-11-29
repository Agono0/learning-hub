import { storedUnlinkedMentions } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../route'

type Context = { params: Promise<{ id: string }> }

/** GET /api/pages/:id/mentions?workspaceId=  text in other pages that names this page without linking it. */
export const GET = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  return pageAction(() => Response.json({ mentions: storedUnlinkedMentions(id, pageScope(req)) }))
})
