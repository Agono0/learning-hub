/**
 * Local graph of one note (spec 05.47 KNW-600 to KNW-604).
 *
 * A small graph around the open note: neighbours up to a depth of 1 to 3
 * (KNW-085), direction all, outgoing or incoming, a 300 node cap with a
 * notice and a way to narrow, and the open note centred and marked. The
 * expansion itself is `neighborhood.ts`; this module pins the local view's
 * own limits, request parsing and cache key.
 *
 * Settings are per device (KNW-600 rule 8): nothing here persists.
 * Unreadable notes never appear: callers build the page graph from readable
 * pages only, and an unknown centre raises `unknown-focus`.
 *
 * Pure: no clock, storage or network.
 */
import type { GraphEdge, LinkGraph } from '../pages/link-graph'
import {
  buildNeighborhood,
  NeighborhoodError,
  type Neighborhood,
  type NeighborhoodDirection,
  type NeighborhoodNode,
} from './neighborhood'

/** Node and edge shapes the local view renders; aliases of the expansion types. */
export type LocalGraphNode = NeighborhoodNode
export type LocalGraphEdge = GraphEdge

export const LOCAL_GRAPH_MIN_DEPTH = 1
export const LOCAL_GRAPH_MAX_DEPTH = 3
/** KNW-085 rule 6 via KNW-600 rule 5: the 301st node is dropped with a notice. */
export const LOCAL_GRAPH_NODE_CAP = 300
export const LOCAL_GRAPH_DEFAULT_DEPTH = 1
/** KNW-604 rule 5: repeat requests inside this window use the cached answer. */
export const LOCAL_GRAPH_CACHE_TTL_MS = 60_000

export type LocalGraphDirection = 'all' | 'outgoing' | 'incoming'

export interface LocalGraphView extends Neighborhood {
  direction: NeighborhoodDirection
  /** Stable cache key for the 60 second client cache (KNW-604 rule 5). */
  cacheKey: string
  /** True when the cap dropped nodes; the UI offers a way to narrow. */
  notice: { capped: true; dropped: number } | null
}

const DIRECTION_MAP: Record<LocalGraphDirection, NeighborhoodDirection> = {
  all: 'both',
  outgoing: 'out',
  incoming: 'in',
}

export interface LocalGraphQuery {
  depth?: unknown
  direction?: unknown
}

/**
 * Parses the query of `GET /api/graph/local?noteId=&depth=&dir=`.
 * Depth must be an integer from 1 to 3; anything else (including 4) is
 * rejected with `invalid-depth` so the route can answer 400. Direction is
 * all, outgoing or incoming; anything else is `invalid-direction`.
 */
export function parseLocalGraphQuery(query: LocalGraphQuery): {
  depth: number
  direction: LocalGraphDirection
} {
  let depth = LOCAL_GRAPH_DEFAULT_DEPTH
  if (query.depth !== undefined && query.depth !== null && query.depth !== '') {
    const n = typeof query.depth === 'number' ? query.depth : Number(String(query.depth))
    if (!Number.isInteger(n) || n < LOCAL_GRAPH_MIN_DEPTH || n > LOCAL_GRAPH_MAX_DEPTH) {
      throw new NeighborhoodError(
        'invalid-depth',
        `Local graph depth must be an integer between ${LOCAL_GRAPH_MIN_DEPTH} and ${LOCAL_GRAPH_MAX_DEPTH}.`,
      )
    }
    depth = n
  }
  const direction = (query.direction ?? 'all') as LocalGraphDirection
  if (direction !== 'all' && direction !== 'outgoing' && direction !== 'incoming') {
    throw new NeighborhoodError(
      'invalid-direction',
      `Unknown local graph direction: ${String(query.direction)}`,
    )
  }
  return { depth, direction }
}

/**
 * The local graph around `centerId`. Applies the 300 node cap; when the cap
 * drops nodes the view carries a notice so the UI can offer narrowing
 * (KNW-600 rule 5, acceptance: the 301st node is dropped with a notice).
 */
export function buildLocalGraphView(
  graph: LinkGraph,
  centerId: string,
  options: { depth?: number; direction?: LocalGraphDirection; workspaceId?: string } = {},
): LocalGraphView {
  const { depth, direction } = parseLocalGraphQuery({
    depth: options.depth,
    direction: options.direction,
  })
  const view = buildNeighborhood(graph, centerId, {
    depth,
    direction: DIRECTION_MAP[direction],
    minDepth: LOCAL_GRAPH_MIN_DEPTH,
    maxDepth: LOCAL_GRAPH_MAX_DEPTH,
    cap: LOCAL_GRAPH_NODE_CAP,
  })
  return {
    ...view,
    depth,
    cacheKey: localGraphCacheKey(options.workspaceId ?? '', centerId, depth, direction),
    notice: view.capped ? { capped: true, dropped: view.dropped } : null,
  }
}

/** The stable key the 60 second client cache stores a view under. */
export function localGraphCacheKey(
  workspaceId: string,
  noteId: string,
  depth: number,
  direction: LocalGraphDirection,
): string {
  return `${workspaceId}::${noteId}::${depth}::${direction}`
}

/** True while a cached entry is inside its 60 second freshness window. */
export function localGraphCacheFresh(cachedAt: number, now: number): boolean {
  return now - cachedAt < LOCAL_GRAPH_CACHE_TTL_MS
}
