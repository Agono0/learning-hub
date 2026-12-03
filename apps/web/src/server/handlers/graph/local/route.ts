/**
 * Local graph of one note (spec 05.47 KNW-600; route named in the spec).
 *
 * GET /api/graph/local?workspaceId=&noteId=&depth=1..3&dir=all|outgoing|incoming
 *
 * The neighbourhood of one page, links followed in the chosen direction, at
 * most 300 nodes; when the cap drops nodes the answer says so and how many,
 * so the client can offer a way to narrow. Depth 4 is a 400, not a clamp.
 * The graph is built from the workspace's live pages only: deleted or
 * unreadable pages never appear, and a note id outside the workspace is a
 * 404 rather than a leak that the page exists elsewhere.
 */
import { getStoredPage, storedLinkGraph } from '@learning-hub/db'
import { buildLocalGraphView, parseLocalGraphQuery } from '@learning-hub/core/knowledge-graph/local'
import { withRoute } from '@/lib/api'
import { pageAction } from '../../pages/_collab'
import { mapProblem, pageScope } from '../_shared'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const url = new URL(req.url)
  const noteId = url.searchParams.get('noteId') ?? url.searchParams.get('page') ?? ''
  if (!noteId) return Response.json({ error: 'noteId is required' }, { status: 400 })
  return pageAction(() => {
    try {
      const { depth, direction } = parseLocalGraphQuery({
        depth: url.searchParams.get('depth') ?? undefined,
        direction: url.searchParams.get('dir') ?? url.searchParams.get('direction') ?? undefined,
      })
      // A page from another workspace answers 404, not a graph leak.
      getStoredPage(noteId, workspaceId)
      const view = buildLocalGraphView(storedLinkGraph(workspaceId), noteId, {
        depth,
        direction,
        workspaceId,
      })
      return Response.json({
        noteId,
        depth: view.depth,
        direction,
        nodes: view.nodes,
        edges: view.edges,
        capped: view.capped,
        dropped: view.dropped,
        cacheKey: view.cacheKey,
      })
    } catch (err) {
      mapProblem(err)
    }
  })
})
