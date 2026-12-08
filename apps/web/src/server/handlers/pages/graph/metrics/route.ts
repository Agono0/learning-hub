/**
 * Graph metrics (spec 05 KNW-200 to KNW-204, KNW-207).
 *
 * GET /api/pages/graph/metrics?workspaceId=
 *   Numbers over the stored page link graph: pages, links, density, clustering and components,
 *   the topic clusters, the pages whose removal splits the graph, the pages most shortest paths
 *   run through, the pages with no links at all, the pages with broken links, and pairs from
 *   different clusters that share neighbours. The core decides every number; this route only
 *   reads the graph and hands it over.
 */
import { storedLinkGraph } from '@learning-hub/db/repos/page-graph'
import {
  MIN_PAGES_FOR_BRIDGES,
  REPORT_ROW_CAP,
  bottleneckShares,
  bridgePages,
  graphMetrics,
  toTwoDecimals,
} from '@learning-hub/core/pages/graph-analysis'
import {
  buildClusters,
  crossClusterPairs,
  detectClusters,
} from '@learning-hub/core/pages/graph-clusters'
import { orphanPages } from '@learning-hub/core/pages/link-graph'
import { withRoute } from '@/lib/api'
import { pageScope } from '../../_collab'
import { cachedGraphCompute } from '../_compute'
import { graphFacts } from '../insights/route'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  // KNW-209: served from the compute cache while the stored graph is unchanged.
  const { payload, cached } = cachedGraphCompute(workspaceId, 'metrics', 'workspace', () => {
    const graph = storedLinkGraph(workspaceId)
    const title = new Map(graph.nodes.map((n) => [n.id, n.title]))
    const labels = detectClusters(graph)
    const clusters = buildClusters(graph, labels)
    const bridges = bridgePages(graph)
    const facts = graphFacts(workspaceId)
    return {
      metrics: graphMetrics(graph),
      densityText:
        graphMetrics(graph).density === null
          ? null
          : toTwoDecimals(graphMetrics(graph).density as number),
      clusters: {
        topics: clusters
          .filter((c) => c.kind === 'topic')
          .map((c) => ({ id: c.id, name: c.name, pages: c.pages.length }))
          .slice(0, REPORT_ROW_CAP),
        pairs: clusters.filter((c) => c.kind === 'pair').length,
        singletons: clusters.filter((c) => c.kind === 'singleton').length,
      },
      bridges: bridges,
      minPagesForBridges: MIN_PAGES_FOR_BRIDGES,
      bottlenecks: bottleneckShares(graph)
        .filter((b) => b.share > 0)
        .slice(0, 10)
        .map((b) => ({ ...b, title: title.get(b.id) ?? '' })),
      orphans: orphanPages(graph).map((n) => ({ id: n.id, title: n.title })),
      brokenLinks: [...facts.broken.entries()]
        .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
        .slice(0, REPORT_ROW_CAP)
        .map(([id, count]) => ({ id, title: title.get(id) ?? '', count })),
      crossPairs: crossClusterPairs(graph, labels, 10).map((p) => ({
        a: title.get(p.a) ?? p.a,
        b: title.get(p.b) ?? p.b,
        shared: p.shared,
      })),
    }
  })
  return Response.json({ ...payload, cached })
})
