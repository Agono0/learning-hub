/**
 * Shortest path between two pages (spec 05 KNW-202).
 *
 * GET /api/pages/graph/path?workspaceId=&from=&to=&directed=1
 *   The chain of links between two pages, each step with the page titles, whether it was followed
 *   against its direction, and the link type when the link carries one. The core decides the path;
 *   this route reads the graph and names what it found: a path with up to two equal length choices,
 *   a "more than 8 steps apart" answer with the nearest common neighbour, or a not connected state
 *   naming both pages.
 */
import { z } from 'zod'
import { listLinkAnnotations, storedLinkGraph } from '@learning-hub/db'
import { MAX_PATH_STEPS, shortestPath } from '@learning-hub/core/pages/graph-analysis'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { pageScope } from '../../_collab'

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    from: z.string().min(1),
    to: z.string().min(1),
    directed: z.enum(['0', '1']).optional(),
  })
  .strict()

/** The link type of one directed pair, from the annotations of the page the link is written in. */
function typeOf(
  annotations: Map<string, string>,
  from: string,
  to: string,
  reversed: boolean,
): string | null {
  const key = reversed ? `${to}\u0000${from}` : `${from}\u0000${to}`
  return annotations.get(key) ?? null
}

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  const query = readQuery(req, querySchema)
  const graph = storedLinkGraph(workspaceId)
  const titles = new Map(graph.nodes.map((node) => [node.id, node.title]))
  if (!titles.has(query.from) || !titles.has(query.to)) {
    throw new ApiError(404, 'One of those pages is not in this workspace')
  }
  const annotations = new Map<string, string>()
  for (const node of graph.nodes) {
    for (const annotation of listLinkAnnotations(node.id)) {
      if (!annotation.targetPageId) continue
      annotations.set(`${node.id}\u0000${annotation.targetPageId}`, annotation.type)
    }
  }
  const result = shortestPath(graph, query.from, query.to, { directed: query.directed === '1' })
  const named = (steps: { from: string; to: string; reversed: boolean }[]) =>
    steps.map((step) => ({
      from: step.from,
      to: step.to,
      fromTitle: titles.get(step.from) ?? '',
      toTitle: titles.get(step.to) ?? '',
      reversed: step.reversed,
      type: typeOf(annotations, step.from, step.to, step.reversed),
    }))
  return Response.json({
    result:
      result.kind === 'path'
        ? {
            kind: 'path' as const,
            length: result.length,
            steps: named(result.steps),
            alternatives: result.alternatives.map(named),
          }
        : result.kind === 'too-far'
          ? {
              kind: 'too-far' as const,
              atLeast: result.atLeast,
              limit: MAX_PATH_STEPS,
              nearestCommon: result.nearestCommon,
              nearestCommonTitle: result.nearestCommon
                ? (titles.get(result.nearestCommon) ?? '')
                : null,
            }
          : { kind: result.kind },
    from: { id: query.from, title: titles.get(query.from) ?? '' },
    to: { id: query.to, title: titles.get(query.to) ?? '' },
  })
})
