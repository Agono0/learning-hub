/**
 * Clusters at a date (spec 05.23 KNW-374): rebuild the graph for the
 * date from the event log and cluster it with the fixed-seed community
 * method (rule 1); the seed is returned for reproducibility (rule 7).
 * Read only (rule 8).
 */
import { z } from 'zod'
import { clusterLabel, type ClusterInfo } from '@learning-hub/core/knowledge-graph/index'
import { detectClusters, buildClusters } from '@learning-hub/core/pages/graph-clusters'
import { backfillLinkEvents, listLinkEvents } from '@learning-hub/db/repos/link-events'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../pages/_collab'
import { graphAt } from '@learning-hub/core/knowledge-graph/index'
import { getDb } from '@learning-hub/db/client'
import { workspacePages } from '@learning-hub/db/schema/24-plans-and-usage-bundle-9-slice-9e-spec-15-2-'
import { eq } from 'drizzle-orm'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/** Fixed seed for reproducible clusters (KNW-374 rules 1 and 7). */
export const CLUSTER_SEED = 42

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    date: z.string().min(1),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  const at = Number(query.date) || Date.parse(query.date)
  if (!Number.isFinite(at) || at <= 0)
    return Response.json({ error: 'Invalid date' }, { status: 400 })
  backfillLinkEvents(workspaceId, principal.actorId)
  const historical = graphAt(listLinkEvents(workspaceId), at)
  const titles = new Map(
    getDb()
      .select({
        id: workspacePages.id,
        title: workspacePages.title,
        createdAt: workspacePages.createdAt,
      })
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, workspaceId))
      .all()
      .filter((p) => p.createdAt <= at)
      .map((p) => [p.id, p.title]),
  )
  const nodeIds = [...historical.nodeIds].filter((id) => titles.has(id))
  const keep = new Set(nodeIds)
  const graph = {
    nodes: nodeIds.sort().map((id) => ({ id, title: titles.get(id) ?? '', degree: 0 })),
    edges: historical.links
      .filter((l) => keep.has(l.sourceId) && keep.has(l.targetId))
      .map((l) => ({ from: l.sourceId, to: l.targetId, weight: 1 })),
  }
  const degree = new Map<string, number>()
  for (const e of graph.edges) {
    degree.set(e.from, (degree.get(e.from) ?? 0) + 1)
    degree.set(e.to, (degree.get(e.to) ?? 0) + 1)
  }
  const labels = detectClusters(graph, CLUSTER_SEED)
  const built = buildClusters(graph, labels)
  const clusters: ClusterInfo[] = built
    .map((c) => ({
      id: c.id,
      label: clusterLabel(
        c.pages,
        (id) => titles.get(id) ?? null,
        (id) => degree.get(id) ?? 0,
      ),
      pageIds: [...c.pages].sort(),
    }))
    .sort((a, b) => b.pageIds.length - a.pageIds.length || (a.id < b.id ? -1 : 1))
  return Response.json({
    date: new Date(at).toISOString(),
    seed: CLUSTER_SEED,
    incomplete: historical.incomplete,
    clusters,
  })
})
