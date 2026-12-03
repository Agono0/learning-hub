import { storedLinkGraph } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../route'

/** GET /api/pages/graph?workspaceId=  every live page as a node, resolved links as collapsed edges. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return pageAction(() => Response.json(storedLinkGraph(pageScope(req, 'content.read'))))
})
