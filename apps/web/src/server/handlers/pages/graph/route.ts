import { listStoredPages, storedLinkGraph } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, readableForCaller } from '../route'

/** GET /api/pages/graph?workspaceId=  every live page as a node, resolved links as collapsed edges. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.read')
    // Only the pages this caller may open are nodes, and only links between them are edges.
    const readable = readableForCaller(
      req,
      workspaceId,
      listStoredPages(workspaceId).map((p) => p.id),
    )
    return Response.json(storedLinkGraph(workspaceId, undefined, readable))
  })
})
