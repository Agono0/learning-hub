import { changeStoredPageTree } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../route'
export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  return pageAction(() =>
    Response.json(changeStoredPageTree(id, pageScope(req), { kind: 'restore' })),
  )
})
