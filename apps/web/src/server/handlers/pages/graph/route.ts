import { storedLinkGraphWithFacts } from '@learning-hub/db/repos/page-graph'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { readablePageIds } from '@learning-hub/db/repos/page-access'
import { pageAction, pageScope } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/**
 * GET /api/pages/graph?workspaceId=  every live page as a node, resolved links as collapsed edges.
 * Nodes carry the facts the graph controls filter and group on (KNW-360/KNW-361): kind, the stored
 * times as ISO strings and the page properties.
 */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.read')
    // Only the pages this caller may open are nodes, and only links between them are edges.
    const readable = readablePageIds({
      workspaceId,
      pageIds: listStoredPages(workspaceId).map((p) => p.id),
      principalId: requirePrincipal(req, { allowMember: true }).actorId,
    })
    return Response.json(storedLinkGraphWithFacts(workspaceId, undefined, readable))
  })
})
