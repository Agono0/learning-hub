/**
 * Page link graph (Obsidian graph view): nodes are live pages, edges are
 * resolved page links between different pages, collapsed per pair. The local
 * graph is the neighbourhood of one page to a depth, links followed in both
 * directions.
 */
import type { PageLink } from './links'
import type { Page } from './types'

export interface GraphNode {
  id: string
  title: string
  /** Links in plus links out, after collapsing. */
  degree: number
}
export interface GraphEdge {
  from: string
  to: string
  /** How many individual links back this edge. */
  weight: number
  /**
   * Sorted unique link kinds (KNW-530) of the collapsed links, when the
   * builder recorded them. Optional so older constructors keep compiling.
   */
  kinds?: string[]
}
export interface LinkGraph {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export function buildLinkGraph(
  pages: Iterable<Page>,
  links: readonly PageLink[],
  workspaceId: string,
): LinkGraph {
  const live = new Map<string, Page>()
  for (const p of pages)
    if (p.workspaceId === workspaceId && p.deletedAt === null) live.set(p.id, p)
  const edgeMap = new Map<string, GraphEdge>()
  const kindMap = new Map<string, Set<string>>()
  for (const l of links) {
    if (!l.targetPageId || l.targetPageId === l.sourcePageId) continue
    if (!live.has(l.sourcePageId) || !live.has(l.targetPageId)) continue
    const key = `${l.sourcePageId}\u0000${l.targetPageId}`
    const e = edgeMap.get(key)
    if (e) e.weight++
    else edgeMap.set(key, { from: l.sourcePageId, to: l.targetPageId, weight: 1 })
    if (l.kind) {
      const set = kindMap.get(key) ?? new Set<string>()
      set.add(l.kind)
      kindMap.set(key, set)
    }
  }
  for (const [key, e] of edgeMap) {
    const kinds = kindMap.get(key)
    if (kinds && kinds.size > 0) e.kinds = [...kinds].sort()
  }
  const edges = [...edgeMap.values()].sort((a, b) =>
    a.from === b.from ? (a.to < b.to ? -1 : 1) : a.from < b.from ? -1 : 1,
  )
  const degree = new Map<string, number>()
  for (const e of edges) {
    degree.set(e.from, (degree.get(e.from) ?? 0) + 1)
    degree.set(e.to, (degree.get(e.to) ?? 0) + 1)
  }
  const nodes = [...live.values()]
    .map((p) => ({ id: p.id, title: p.title, degree: degree.get(p.id) ?? 0 }))
    .sort((a, b) => (a.id < b.id ? -1 : 1))
  return { nodes, edges }
}

/** Neighbourhood of `centerId` within `depth` hops (clamped 1 to 5). Empty when the page is not in the graph. */
export function localGraph(graph: LinkGraph, centerId: string, depth = 1): LinkGraph {
  if (!graph.nodes.some((n) => n.id === centerId)) return { nodes: [], edges: [] }
  const hops = Math.min(5, Math.max(1, Math.floor(depth)))
  const seen = new Set([centerId])
  let frontier = [centerId]
  for (let d = 0; d < hops && frontier.length; d++) {
    const next: string[] = []
    for (const e of graph.edges) {
      for (const [a, b] of [
        [e.from, e.to],
        [e.to, e.from],
      ] as const) {
        if (frontier.includes(a) && !seen.has(b)) {
          seen.add(b)
          next.push(b)
        }
      }
    }
    frontier = next
  }
  return {
    nodes: graph.nodes.filter((n) => seen.has(n.id)),
    edges: graph.edges.filter((e) => seen.has(e.from) && seen.has(e.to)),
  }
}

/** Pages nothing links to and that link nowhere: Obsidian's orphan filter. */
export function orphanPages(graph: LinkGraph): GraphNode[] {
  return graph.nodes.filter((n) => n.degree === 0)
}
