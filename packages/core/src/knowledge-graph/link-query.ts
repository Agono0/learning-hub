/**
 * Graph queries over the page link graph (spec 05 KNW-080, KNW-362). Pure and deterministic: a
 * breadth-first walk from one page in a chosen direction, to a depth of 1 to 5, with the number of
 * distinct paths that reach each page, plus the neighbours two pages share.
 */

export interface QueryEdge {
  from: string
  to: string
  type?: 'link' | 'embed' | 'mention'
}

export type QueryDirection = 'out' | 'in' | 'both'

export interface LinkQuery {
  from: string
  direction: QueryDirection
  /** 1 to 5; anything else is a `bad-depth` problem. */
  depth: number
  /** Keep only edges of these types. Empty or missing keeps every type. */
  types?: readonly ('link' | 'embed' | 'mention')[]
  limit?: number
}

export interface QueryNode {
  pageId: string
  distance: number
  /** Distinct shortest paths that reach this page, so a page two hops away says how many ways. */
  paths: number
}

export interface LinkQueryResult {
  from: string
  nodes: QueryNode[]
  /** True when the node list was cut at the limit; `total` is the real count. */
  truncated: boolean
  total: number
}

export class LinkQueryError extends Error {
  readonly problem: 'bad-depth' | 'bad-direction' | 'unknown-focus'
  constructor(problem: LinkQueryError['problem'], message: string) {
    super(message)
    this.problem = problem
  }
}

export const MAX_QUERY_DEPTH = 5
export const DEFAULT_QUERY_LIMIT = 500

function adjacency(
  edges: readonly QueryEdge[],
  direction: QueryDirection,
  types: readonly string[] | undefined,
): Map<string, string[]> {
  const adj = new Map<string, Set<string>>()
  const add = (a: string, b: string) => {
    if (a === b) return
    let set = adj.get(a)
    if (!set) adj.set(a, (set = new Set()))
    set.add(b)
  }
  for (const e of edges) {
    if (types && types.length > 0 && !types.includes(e.type ?? 'link')) continue
    if (direction !== 'in') add(e.from, e.to)
    if (direction !== 'out') add(e.to, e.from)
  }
  return new Map([...adj].map(([k, v]) => [k, [...v].sort()]))
}

export function runLinkQuery(
  nodeIds: readonly string[],
  edges: readonly QueryEdge[],
  query: LinkQuery,
): LinkQueryResult {
  if (!Number.isInteger(query.depth) || query.depth < 1 || query.depth > MAX_QUERY_DEPTH) {
    throw new LinkQueryError(
      'bad-depth',
      `depth must be a whole number from 1 to ${MAX_QUERY_DEPTH}`,
    )
  }
  if (query.direction !== 'in' && query.direction !== 'out' && query.direction !== 'both') {
    throw new LinkQueryError('bad-direction', 'direction must be in, out or both')
  }
  if (!nodeIds.includes(query.from)) {
    throw new LinkQueryError('unknown-focus', 'The page is not in the graph')
  }
  const adj = adjacency(edges, query.direction, query.types)
  const live = new Set(nodeIds)
  const dist = new Map<string, number>([[query.from, 0]])
  const paths = new Map<string, number>([[query.from, 1]])
  let frontier = [query.from]
  for (let d = 1; d <= query.depth && frontier.length > 0; d++) {
    const next: string[] = []
    for (const id of frontier) {
      for (const n of adj.get(id) ?? []) {
        if (!live.has(n)) continue
        const seen = dist.get(n)
        if (seen === undefined) {
          dist.set(n, d)
          paths.set(n, paths.get(id) ?? 1)
          next.push(n)
        } else if (seen === d) {
          paths.set(n, (paths.get(n) ?? 0) + (paths.get(id) ?? 1))
        }
      }
    }
    frontier = next
  }
  const all: QueryNode[] = [...dist.entries()]
    .filter(([id]) => id !== query.from)
    .map(([pageId, distance]) => ({ pageId, distance, paths: paths.get(pageId) ?? 1 }))
    .sort(
      (a, b) => a.distance - b.distance || b.paths - a.paths || a.pageId.localeCompare(b.pageId),
    )
  const limit = Math.max(1, query.limit ?? DEFAULT_QUERY_LIMIT)
  return {
    from: query.from,
    nodes: all.slice(0, limit),
    truncated: all.length > limit,
    total: all.length,
  }
}

/** Pages both `a` and `b` link to or are linked from, in either direction, sorted by id. */
export function commonNeighbours(edges: readonly QueryEdge[], a: string, b: string): string[] {
  const adj = adjacency(edges, 'both', undefined)
  const left = new Set(adj.get(a) ?? [])
  return (adj.get(b) ?? []).filter((n) => left.has(n) && n !== a && n !== b)
}
