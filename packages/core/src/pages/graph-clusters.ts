/**
 * Topic clusters over the page link graph (spec KNW-201).
 * Deterministic label propagation: nodes are visited in id order and ties go to
 * the smallest label, so the same graph gives the same clusters and a refresh
 * does not shuffle them. The seed rotates the visiting order only when given.
 */
import type { LinkGraph } from './link-graph'
import { undirectedAdjacency } from './graph-analysis'

/** A cluster smaller than this is a group, not a topic (KNW-201 rule 3). */
export const MIN_TOPIC_CLUSTER = 3
/** More than this share of changed assignments shows the clusters changed line (rule 6, proposal). */
export const CLUSTER_CHANGE_NOTICE_RATIO = 0.3

export interface Cluster {
  id: string
  pages: string[]
  /** Title of the most central page, or null when the cluster is a pair or singleton. */
  name: string | null
  kind: 'topic' | 'pair' | 'singleton'
}

function seededOrder(ids: string[], seed: number): string[] {
  if (seed === 0) return ids
  const k = Math.abs(seed) % ids.length || 0
  return [...ids.slice(k), ...ids.slice(0, k)]
}

/** Assign each page a cluster label. Unlinked pages stay singletons. */
export function detectClusters(graph: LinkGraph, seed = 0, maxRounds = 20): Map<string, string> {
  const adj = undirectedAdjacency(graph)
  const ids = seededOrder([...adj.keys()].sort(), seed)
  const label = new Map<string, string>(ids.map((i) => [i, i]))
  for (let round = 0; round < maxRounds; round++) {
    let changed = false
    for (const id of ids) {
      const nb = adj.get(id)
      if (!nb || nb.size === 0) continue
      const counts = new Map<string, number>()
      counts.set(label.get(id)!, 0)
      for (const n of nb) counts.set(label.get(n)!, (counts.get(label.get(n)!) ?? 0) + 1)
      let best = label.get(id)!
      let bestN = -1
      for (const [l, c] of [...counts].sort(([a], [b]) => (a < b ? -1 : 1))) {
        if (c > bestN) {
          best = l
          bestN = c
        }
      }
      if (best !== label.get(id)) {
        label.set(id, best)
        changed = true
      }
    }
    if (!changed) break
  }
  return label
}

/**
 * Build named clusters. `manual` maps a page to a cluster key chosen by hand and
 * wins over the computed one (rule 4). A cluster named by its most connected
 * page, ties by title then id (rule 2).
 */
export function buildClusters(
  graph: LinkGraph,
  labels: ReadonlyMap<string, string>,
  manual: ReadonlyMap<string, string> = new Map(),
): Cluster[] {
  const adj = undirectedAdjacency(graph)
  const title = new Map(graph.nodes.map((n) => [n.id, n.title]))
  const groups = new Map<string, string[]>()
  for (const id of [...labels.keys()].sort()) {
    const key = manual.get(id) ?? labels.get(id)!
    groups.set(key, [...(groups.get(key) ?? []), id])
  }
  const out: Cluster[] = []
  for (const [key, pages] of groups) {
    const kind =
      pages.length >= MIN_TOPIC_CLUSTER ? 'topic' : pages.length === 2 ? 'pair' : 'singleton'
    let name: string | null = null
    if (kind === 'topic') {
      const inCluster = new Set(pages)
      const central = [...pages].sort((a, b) => {
        const da = [...(adj.get(a) ?? [])].filter((x) => inCluster.has(x)).length
        const db = [...(adj.get(b) ?? [])].filter((x) => inCluster.has(x)).length
        return (
          db - da ||
          (title.get(a)! < title.get(b)! ? -1 : title.get(a)! > title.get(b)! ? 1 : a < b ? -1 : 1)
        )
      })[0]!
      name = title.get(central) ?? null
    }
    out.push({ id: key, pages, name, kind })
  }
  return out.sort((a, b) => b.pages.length - a.pages.length || (a.id < b.id ? -1 : 1))
}

/** Share of pages whose cluster changed between two computations, and whether to show the notice. */
export function clusterChange(
  before: ReadonlyMap<string, string>,
  after: ReadonlyMap<string, string>,
): { moved: number; ratio: number; notice: boolean } {
  const group = (m: ReadonlyMap<string, string>) => {
    const g = new Map<string, string[]>()
    for (const [id, l] of m) g.set(l, [...(g.get(l) ?? []), id])
    return g
  }
  // Compare partitions, not labels: a pure relabel is not a change.
  const b = group(before)
  const a = group(after)
  let moved = 0
  for (const [id, l] of after) {
    const old = before.get(id)
    if (old === undefined) continue
    const was = new Set(b.get(old))
    const now = new Set(a.get(l))
    const same = was.size === now.size && [...was].every((x) => now.has(x))
    if (!same) moved++
  }
  const total = Math.max(1, [...after.keys()].filter((id) => before.has(id)).length)
  return { moved, ratio: moved / total, notice: moved / total > CLUSTER_CHANGE_NOTICE_RATIO }
}

/** A suggestion pair is cross domain only across clusters (KNW-207 rule 1). */
export function crossClusterPairs(
  graph: LinkGraph,
  labels: ReadonlyMap<string, string>,
  limit = 10,
): { a: string; b: string; shared: number }[] {
  const adj = undirectedAdjacency(graph)
  const ids = [...adj.keys()].sort()
  const rows: { a: string; b: string; shared: number }[] = []
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i]!
      const b = ids[j]!
      if (labels.get(a) === labels.get(b) || adj.get(a)!.has(b)) continue
      const shared = [...adj.get(a)!].filter((x) => adj.get(b)!.has(x)).length
      if (shared > 0) rows.push({ a, b, shared })
    }
  return rows
    .sort((x, y) => y.shared - x.shared || (x.a + x.b < y.a + y.b ? -1 : 1))
    .slice(0, limit)
}
