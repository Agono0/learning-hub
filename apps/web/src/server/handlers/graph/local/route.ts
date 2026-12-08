/**
 * Local graph of one note (spec 05.47 KNW-600, filters KNW-602; route named in
 * the spec).
 *
 * GET /api/graph/local?workspaceId=&noteId=&depth=1..3&dir=all|outgoing|incoming
 *                     &tag=&type=&from=&to=&pinned=
 *
 * The neighbourhood of one page, links followed in the chosen direction, at
 * most 300 nodes; when the cap drops nodes the answer says so and how many,
 * so the client can offer a way to narrow. Depth 4 is a 400, not a clamp.
 * The graph is built from the workspace's live pages only: deleted or
 * unreadable pages never appear, and a note id outside the workspace is a
 * 404 rather than a leak that the page exists elsewhere.
 *
 * The filter bar (KNW-602) narrows by tag, page type and a day range on the
 * note's update time. Non-matching notes are dimmed, never removed, and the
 * answer carries `matchCount` and `total` so the bar can show the count. An
 * invalid filter value is a 400 with one problem per value (rule 8). The
 * filter travels in the URL: `filterQuery` is the canonical string the client
 * puts back, and a pinned filter survives a note change.
 */
import { storedGraphNodeFacts } from '@learning-hub/db/repos/graph-facts'
import { storedLinkGraph } from '@learning-hub/db/repos/page-graph'
import { getStoredPage } from '@learning-hub/db/repos/pages'
import { buildLocalGraphView, parseLocalGraphQuery } from '@learning-hub/core/knowledge-graph/local'
import {
  applyLocalGraphFilter,
  LocalFilterError,
  localFilterQueryString,
  parseLocalGraphFilter,
} from '@learning-hub/core/knowledge-graph/local-filters'
import { withRoute } from '@/lib/api'
import { pageAction } from '../../pages/_collab'
import { mapProblem, pageScope } from '../_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/** Every value of a repeatable parameter, plus its comma form. */
const values = (url: URL, name: string): string[] => url.searchParams.getAll(name)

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
      let filter
      try {
        filter = parseLocalGraphFilter({
          tag: values(url, 'tag'),
          tags: url.searchParams.get('tags') ?? undefined,
          type: values(url, 'type'),
          types: url.searchParams.get('types') ?? undefined,
          from: url.searchParams.get('from') ?? undefined,
          to: url.searchParams.get('to') ?? undefined,
          pinned: url.searchParams.get('pinned') ?? undefined,
        })
      } catch (err) {
        if (!(err instanceof LocalFilterError)) throw err
        return Response.json(
          { error: 'Invalid filter', problems: [{ problem: err.problem, message: err.message }] },
          { status: 400 },
        )
      }
      // A page from another workspace answers 404, not a graph leak.
      getStoredPage(noteId, workspaceId)
      const view = buildLocalGraphView(storedLinkGraph(workspaceId), noteId, {
        depth,
        direction,
        workspaceId,
      })
      const filtered = applyLocalGraphFilter(view, storedGraphNodeFacts(workspaceId), filter)
      return Response.json({
        noteId,
        depth: view.depth,
        direction,
        nodes: filtered.nodes,
        edges: filtered.edges,
        capped: view.capped,
        dropped: view.dropped,
        cacheKey: view.cacheKey,
        matchCount: filtered.matchCount,
        total: filtered.total,
        filter,
        filterQuery: localFilterQueryString(filter),
      })
    } catch (err) {
      mapProblem(err)
    }
  })
})
