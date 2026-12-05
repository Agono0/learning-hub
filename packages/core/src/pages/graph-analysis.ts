/**
 * Graph insights over the page link graph (spec KNW-200 to KNW-204).
 *
 * AS-BUILT note: `knowledge-graph/traversal.ts` already holds the prerequisite
 * path, curriculum bottleneck and cross domain functions for concept graphs.
 * This module covers the page link graph from `link-graph.ts`: metrics,
 * communities, bridges, shortest paths and common neighbours. Pure and
 * deterministic: the same graph and seed give the same answer.
 */
import type { LinkGraph } from './link-graph'

/** Graphs with fewer pages than this show no bridge report (KNW-204 rule 6, proposal). */
export const MIN_PAGES_FOR_BRIDGES = 10
/** Paths longer than this are reported as far apart (KNW-202 rule 4, proposal). */
export const MAX_PATH_STEPS = 8
/** Report lists are capped (KNW-203, KNW-204). */
export const REPORT_ROW_CAP = 20

export type Adjacency = Map<string, Set<string>>

/** Undirected distinct neighbours. A pair linked both ways counts once (KNW-200 rule 1). */
export function undirectedAdjacency(graph: LinkGraph): Adjacency {
  const adj: Adjacency = new Map()
  for (const n of graph.nodes) adj.set(n.id, new Set())
  for (const e of graph.edges) {
    if (e.from === e.to) continue
    adj.get(e.from)?.add(e.to)
    adj.get(e.to)?.add(e.from)
  }
  return adj
}

/** Directed out neighbours. */
export function directedAdjacency(graph: LinkGraph): Adjacency {
  const adj: Adjacency = new Map()
  for (const n of graph.nodes) adj.set(n.id, new Set())
  for (const e of graph.edges) if (e.from !== e.to) adj.get(e.from)?.add(e.to)
  return adj
}

export interface GraphMetrics {
  nodes: number
  /** Pages with at least one link. */
  linkedNodes: number
  /** Distinct undirected connections. */
  connections: number
  /** Individual links behind the connections (edge weights). */
  links: number
  /** links over possible pairs among linked pages, or null when fewer than two linked pages. */
  density: number | null
  /** Mean clustering over nodes where it is defined, or null. */
  averageClustering: number | null
  components: number
}

/** Degree of one page: distinct neighbours, plus the link count shown separately. */
export function degreeOf(graph: LinkGraph, id: string): { neighbours: number; links: number } {
  const adj = undirectedAdjacency(graph)
  let links = 0
  for (const e of graph.edges) if (e.from === id || e.to === id) links += e.weight
  return { neighbours: adj.get(id)?.size ?? 0, links }
}

/**
 * Local clustering coefficient. Null (not defined) with fewer than two
 * neighbours, never zero (KNW-200 rule 5).
 */
export function clusteringCoefficient(adj: Adjacency, id: string): number | null {
  const nb = [...(adj.get(id) ?? [])]
  if (nb.length < 2) return null
  let closed = 0
  for (let i = 0; i < nb.length; i++)
    for (let j = i + 1; j < nb.length; j++) if (adj.get(nb[i]!)?.has(nb[j]!)) closed++
  return closed / ((nb.length * (nb.length - 1)) / 2)
}

/** Round to two decimals for display (KNW-200 rule 3). */
export function toTwoDecimals(n: number): string {
  return (Math.round(n * 100) / 100).toFixed(2)
}

/** Connected components as sorted id lists, largest first, ties by first id. */
export function connectedComponents(adj: Adjacency): string[][] {
  const seen = new Set<string>()
  const out: string[][] = []
  for (const start of [...adj.keys()].sort()) {
    if (seen.has(start)) continue
    const comp: string[] = []
    const stack = [start]
    seen.add(start)
    while (stack.length) {
      const id = stack.pop()!
      comp.push(id)
      for (const nb of adj.get(id) ?? [])
        if (!seen.has(nb)) {
          seen.add(nb)
          stack.push(nb)
        }
    }
    out.push(comp.sort())
  }
  return out.sort((a, b) => b.length - a.length || (a[0]! < b[0]! ? -1 : 1))
}

export function graphMetrics(graph: LinkGraph): GraphMetrics {
  const adj = undirectedAdjacency(graph)
  const linked = [...adj.values()].filter((s) => s.size > 0).length
  let connections = 0
  for (const s of adj.values()) connections += s.size
  connections /= 2
  const links = graph.edges.reduce((n, e) => n + e.weight, 0)
  const possible = (linked * (linked - 1)) / 2
  const cs: number[] = []
  for (const id of adj.keys()) {
    const c = clusteringCoefficient(adj, id)
    if (c !== null) cs.push(c)
  }
  return {
    nodes: graph.nodes.length,
    linkedNodes: linked,
    connections,
    links,
    density: linked < 2 ? null : connections / possible,
    averageClustering: cs.length ? cs.reduce((a, b) => a + b, 0) / cs.length : null,
    components: connectedComponents(adj).length,
  }
}

// ------------------------------------------------------------ shortest path

export interface PathStep {
  from: string
  to: string
  /** True when the link was followed against its direction. */
  reversed: boolean
}

export type PathResult =
  | { kind: 'same-page' }
  | { kind: 'not-connected' }
  | { kind: 'too-far'; atLeast: number; nearestCommon: string | null }
  | { kind: 'path'; steps: PathStep[]; length: number; alternatives: PathStep[][] }

/**
 * Shortest path by breadth first search. Undirected by default (KNW-202 rule 1).
 * When several shortest paths exist the first two are returned, ordered by page
 * id so the choice is stable and not random (rule 3). Longer than
 * MAX_PATH_STEPS is reported as too far (rule 4).
 */
export function shortestPath(
  graph: LinkGraph,
  from: string,
  to: string,
  opts: { directed?: boolean } = {},
): PathResult {
  if (from === to) return { kind: 'same-page' }
  const ids = new Set(graph.nodes.map((n) => n.id))
  if (!ids.has(from) || !ids.has(to)) return { kind: 'not-connected' }
  const out = directedAdjacency(graph)
  const und = undirectedAdjacency(graph)
  const next = (id: string): string[] => [...((opts.directed ? out : und).get(id) ?? [])].sort()
  const dist = new Map<string, number>([[from, 0]])
  const parents = new Map<string, string[]>()
  const queue = [from]
  for (let qi = 0; qi < queue.length; qi++) {
    const id = queue[qi]!
    for (const nb of next(id)) {
      if (!dist.has(nb)) {
        dist.set(nb, dist.get(id)! + 1)
        parents.set(nb, [id])
        queue.push(nb)
      } else if (dist.get(nb) === dist.get(id)! + 1) parents.get(nb)!.push(id)
    }
  }
  if (!dist.has(to)) return { kind: 'not-connected' }
  const length = dist.get(to)!
  if (length > MAX_PATH_STEPS) {
    const a = new Set(und.get(from) ?? [])
    const common = [...(und.get(to) ?? [])].filter((x) => a.has(x)).sort()[0] ?? null
    return { kind: 'too-far', atLeast: MAX_PATH_STEPS + 1, nearestCommon: common }
  }
  const paths: string[][] = []
  const walk = (id: string, tail: string[]) => {
    if (paths.length >= 2) return
    if (id === from) {
      paths.push([from, ...tail])
      return
    }
    for (const p of [...parents.get(id)!].sort()) walk(p, [id, ...tail])
  }
  walk(to, [])
  const directedOut = directedAdjacency(graph)
  const toSteps = (p: string[]): PathStep[] =>
    p.slice(1).map((b, i) => {
      const a = p[i]!
      return { from: a, to: b, reversed: !(directedOut.get(a)?.has(b) ?? false) }
    })
  const all = paths.map(toSteps)
  return { kind: 'path', steps: all[0]!, length, alternatives: all.slice(1) }
}

// ------------------------------------------------------ common neighbours

export interface CommonNeighbour {
  id: string
  /** Link type from each side is supplied by the caller, so it is not guessed here. */
  strongBridge: boolean
}

/**
 * Common neighbours of two pages, with the shared count that sorts a list of
 * pairs. `typeOf(a, n)` gives the link type between a and n, if known; a
 * neighbour with the same type to both is a strong bridge (KNW-203 rule 1).
 */
export function commonNeighbours(
  graph: LinkGraph,
  a: string,
  b: string,
  typeOf: (page: string, neighbour: string) => string | undefined = () => undefined,
): { rows: CommonNeighbour[]; total: number } {
  const adj = undirectedAdjacency(graph)
  const sa = adj.get(a) ?? new Set<string>()
  const ids = [...(adj.get(b) ?? [])].filter((x) => sa.has(x) && x !== a && x !== b).sort()
  const rows = ids.map((id) => {
    const ta = typeOf(a, id)
    return { id, strongBridge: ta !== undefined && ta === typeOf(b, id) }
  })
  return { rows: rows.slice(0, REPORT_ROW_CAP), total: rows.length }
}

// ------------------------------------------------------------ bridges

/** Articulation points: pages whose removal raises the component count (KNW-204 rule 1). */
export function bridgePages(
  graph: LinkGraph,
): { id: string; componentsAdded: number }[] | { tooSmall: true } {
  if (graph.nodes.length < MIN_PAGES_FOR_BRIDGES) return { tooSmall: true }
  const adj = undirectedAdjacency(graph)
  const base = connectedComponents(adj).length
  const out: { id: string; componentsAdded: number }[] = []
  for (const id of [...adj.keys()].sort()) {
    if ((adj.get(id)?.size ?? 0) < 2) continue
    const copy: Adjacency = new Map()
    for (const [k, s] of adj) if (k !== id) copy.set(k, new Set([...s].filter((x) => x !== id)))
    // A page with two or more neighbours never leaves an empty component behind.
    const after = connectedComponents(copy).length
    if (after > base) out.push({ id, componentsAdded: after - base })
  }
  return out.sort((a, b) => b.componentsAdded - a.componentsAdded || (a.id < b.id ? -1 : 1))
}

/** Share of shortest paths through each page, as a 0 to 1 value, highest first (KNW-204 rule 2). */
export function bottleneckShares(graph: LinkGraph): { id: string; share: number; rank: number }[] {
  const adj = undirectedAdjacency(graph)
  const ids = [...adj.keys()].sort()
  const through = new Map<string, number>(ids.map((i) => [i, 0]))
  let pairs = 0
  for (let i = 0; i < ids.length; i++) {
    const s = ids[i]!
    const dist = new Map<string, number>([[s, 0]])
    const sigma = new Map<string, number>([[s, 1]])
    const order: string[] = []
    const preds = new Map<string, string[]>()
    const queue = [s]
    for (let qi = 0; qi < queue.length; qi++) {
      const v = queue[qi]!
      order.push(v)
      for (const w of adj.get(v) ?? []) {
        if (!dist.has(w)) {
          dist.set(w, dist.get(v)! + 1)
          queue.push(w)
        }
        if (dist.get(w) === dist.get(v)! + 1) {
          sigma.set(w, (sigma.get(w) ?? 0) + sigma.get(v)!)
          preds.set(w, [...(preds.get(w) ?? []), v])
        }
      }
    }
    pairs += order.length - 1
    const delta = new Map<string, number>()
    for (const w of [...order].reverse()) {
      for (const v of preds.get(w) ?? []) {
        const c = (sigma.get(v)! / sigma.get(w)!) * (1 + (delta.get(w) ?? 0))
        delta.set(v, (delta.get(v) ?? 0) + c)
      }
      if (w !== s) through.set(w, through.get(w)! + (delta.get(w) ?? 0))
    }
  }
  // Each unordered pair was counted from both ends.
  const total = pairs
  const rows = ids
    .map((id) => ({ id, share: total === 0 ? 0 : through.get(id)! / total }))
    .sort((a, b) => b.share - a.share || (a.id < b.id ? -1 : 1))
  return rows.map((r, i) => ({ ...r, rank: i + 1 }))
}
