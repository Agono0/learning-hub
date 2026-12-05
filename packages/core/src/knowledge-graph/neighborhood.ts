/**
 * Deterministic breadth-first neighbourhood of one page in the link graph
 * (spec 05.22 KNW-362, reused by the local graph 05.47 KNW-600).
 *
 * Rules implemented here:
 * - Depth is 1 to 5 (default 2); the local graph view clamps to 1 to 3 in
 *   `local.ts`. Out-of-range depths are rejected, never clamped silently.
 * - Direction is incoming, outgoing or both (default both).
 * - Expansion is breadth first; ties break by link count (higher first),
 *   then title (search-normalized), then id, so the same graph always
 *   expands the same way.
 * - A node cap stops expansion and reports how many nodes were dropped.
 * - Depth-1 nodes carry the count of neighbours hidden by the depth limit
 *   (KNW-362 rule 7).
 *
 * Pure: no clock, storage or locale. The same input always gives the same
 * output, so tests pin the order exactly.
 */
import { normalizeForSearch } from '../i18n/normalize'
import type { GraphEdge, LinkGraph } from '../pages/link-graph'

export type NeighborhoodDirection = 'in' | 'out' | 'both'

export const NEIGHBORHOOD_DEFAULT_DEPTH = 2
export const NEIGHBORHOOD_MIN_DEPTH = 1
export const NEIGHBORHOOD_MAX_DEPTH = 5
/** KNW-362 rule 4: expansion stops at this many nodes and says so. */
export const NEIGHBORHOOD_NODE_CAP = 500

export interface NeighborhoodNode {
  id: string
  title: string
  /** Links in plus links out, after collapsing. */
  degree: number
  /** Hop distance from the focus page; the focus itself is 0. */
  depth: number
  isFocus: boolean
  /** Neighbours this node has that the depth limit or cap kept out. */
  hiddenNeighbors: number
}

export interface Neighborhood {
  focusId: string
  depth: number
  direction: NeighborhoodDirection
  nodes: NeighborhoodNode[]
  edges: GraphEdge[]
  /** True when the node cap stopped expansion (KNW-362 rule 4). */
  capped: boolean
  /** How many nodes the cap kept out. */
  dropped: number
}

export interface NeighborhoodOptions {
  depth?: number
  direction?: NeighborhoodDirection
  /** Node cap; defaults to NEIGHBORHOOD_NODE_CAP. */
  cap?: number
  /** Accepted depth range; defaults to 1..5. The local graph passes 1..3. */
  minDepth?: number
  maxDepth?: number
}

export type NeighborhoodErrorCode = 'invalid-depth' | 'invalid-direction' | 'unknown-focus'

export class NeighborhoodError extends Error {
  readonly code: NeighborhoodErrorCode
  constructor(code: NeighborhoodErrorCode, message: string) {
    super(message)
    this.name = 'NeighborhoodError'
    this.code = code
  }
}

function parseDirection(raw: NeighborhoodDirection | undefined): NeighborhoodDirection {
  const direction = raw ?? 'both'
  if (direction !== 'in' && direction !== 'out' && direction !== 'both') {
    throw new NeighborhoodError('invalid-direction', `Unknown direction: ${String(raw)}`)
  }
  return direction
}

/** Neighbour ids of `id` under the direction rule, in graph edge order. */
function neighbours(graph: LinkGraph, id: string, direction: NeighborhoodDirection): string[] {
  const out: string[] = []
  for (const e of graph.edges) {
    if (direction !== 'in' && e.from === id) out.push(e.to)
    if (direction !== 'out' && e.to === id) out.push(e.from)
  }
  return out
}

/**
 * The neighbourhood of `focusId`. Throws {@link NeighborhoodError} with
 * `invalid-depth` when depth falls outside the accepted range (KNW-600
 * acceptance: depth 4 is rejected on the 1..3 view), `invalid-direction` for
 * an unknown direction and `unknown-focus` when the page is not in the graph
 * (unreadable or missing pages never appear).
 */
export function buildNeighborhood(
  graph: LinkGraph,
  focusId: string,
  options: NeighborhoodOptions = {},
): Neighborhood {
  const minDepth = options.minDepth ?? NEIGHBORHOOD_MIN_DEPTH
  const maxDepth = options.maxDepth ?? NEIGHBORHOOD_MAX_DEPTH
  const depth = options.depth ?? NEIGHBORHOOD_DEFAULT_DEPTH
  if (!Number.isInteger(depth) || depth < minDepth || depth > maxDepth) {
    throw new NeighborhoodError(
      'invalid-depth',
      `Depth must be an integer between ${minDepth} and ${maxDepth}; got ${String(options.depth)}`,
    )
  }
  const direction = parseDirection(options.direction)
  const cap = options.cap ?? NEIGHBORHOOD_NODE_CAP

  const byId = new Map(graph.nodes.map((n) => [n.id, n]))
  const focus = byId.get(focusId)
  if (!focus) {
    throw new NeighborhoodError('unknown-focus', `Page is not in the graph: ${focusId}`)
  }

  // Breadth-first expansion; ties by link count, then normalized title, then id.
  const order = (ids: string[]) =>
    ids.sort((a, b) => {
      const na = byId.get(a)!
      const nb = byId.get(b)!
      if (na.degree !== nb.degree) return nb.degree - na.degree
      const ta = normalizeForSearch(na.title)
      const tb = normalizeForSearch(nb.title)
      if (ta !== tb) return ta < tb ? -1 : 1
      return a < b ? -1 : 1
    })

  const depthOf = new Map<string, number>([[focusId, 0]])
  let frontier = [focusId]
  let capped = false
  let dropped = 0
  for (let d = 1; d <= depth && frontier.length > 0; d++) {
    const candidates: string[] = []
    for (const id of frontier) {
      for (const next of neighbours(graph, id, direction)) {
        if (!depthOf.has(next) && !candidates.includes(next)) candidates.push(next)
      }
    }
    const next: string[] = []
    for (const id of order(candidates)) {
      if (depthOf.size >= cap) {
        capped = true
        dropped++
        continue
      }
      depthOf.set(id, d)
      next.push(id)
    }
    frontier = next
  }

  const nodes: NeighborhoodNode[] = [...depthOf.entries()].map(([id, d]) => {
    const node = byId.get(id)!
    const hidden = neighbours(graph, id, direction).filter((n) => !depthOf.has(n)).length
    return {
      id,
      title: node.title,
      degree: node.degree,
      depth: d,
      isFocus: id === focusId,
      hiddenNeighbors: hidden,
    }
  })
  const edges = graph.edges.filter((e) => depthOf.has(e.from) && depthOf.has(e.to))
  return { focusId, depth, direction, nodes, edges, capped, dropped }
}
