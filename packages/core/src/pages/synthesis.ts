/**
 * Cross domain synthesis suggestions (spec 05 KNW-207).
 *
 * AS-BUILT note: `knowledge-graph/traversal.ts` already has `suggestCrossDomainSyntheses` for the
 * concept graph, where a node carries a domain. The page link graph has no domain field: a page is
 * cross domain when it sits in a different cluster, which is what `graph-clusters.ts` computes. This
 * module holds the page side: the candidate pairs, the words that explain a pair, and the dismissal
 * window. Pure: the clock is passed in, nothing here writes a link or a dismissal.
 */
import type { LinkGraph } from './link-graph'
import { undirectedAdjacency } from './graph-analysis'

/** A dismissed pair stays quiet for this many days (KNW-207 rule 4). */
export const SYNTHESIS_DISMISSAL_DAYS = 90
/** The list is capped at this many rows with a true count (KNW-207 rule 5). */
export const SYNTHESIS_ROW_CAP = 10
const DAY_MS = 24 * 60 * 60 * 1000

export interface SynthesisPair {
  from: string
  to: string
  /** The pages that link to both, which is the whole reason the pair is suggested. */
  shared: string[]
  /** How many of those shared pages there are, before any cap on the shared list. */
  sharedCount: number
}

export interface SynthesisOptions {
  /** Top level folder per page, so two pages under different folders count as cross domain too. */
  domains?: ReadonlyMap<string, string>
  /** Pair ids already dismissed, with when, so the window can be applied. */
  dismissed?: ReadonlyMap<string, number>
  /** Epoch ms; a dismissed pair is silent until its window passes. */
  now?: number
}

/** The key a dismissal is stored under: the two page ids in a fixed order. */
export function synthesisPairKey(a: string, b: string): string {
  return a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`
}

/** True while a dismissal still hides the pair (KNW-207 rule 4). */
export function dismissalHolds(dismissedAt: number, now: number): boolean {
  return now - dismissedAt < SYNTHESIS_DISMISSAL_DAYS * DAY_MS
}

/**
 * Pairs from different clusters, or under different top level folders, that share neighbours and do
 * not already link either way (KNW-207 rules 1 and 6). Ordered by how many neighbours they share, then by id, and capped at the
 * row cap with a true count. Recency is not used: the stored graph carries no page timestamps.
 */
export function synthesisPairs(
  graph: LinkGraph,
  labels: ReadonlyMap<string, string>,
  opts: SynthesisOptions = {},
): { rows: SynthesisPair[]; total: number } {
  const now = opts.now ?? 0
  const adj = undirectedAdjacency(graph)
  const linked = new Set<string>()
  for (const edge of graph.edges) linked.add(`${edge.from}\u0000${edge.to}`)
  const ids = graph.nodes.map((node) => node.id).sort()
  const rows: SynthesisPair[] = []
  for (let i = 0; i < ids.length; i++) {
    const a = ids[i]!
    const labelA = labels.get(a)
    if (labelA === undefined) continue
    const sideA = adj.get(a) ?? new Set<string>()
    for (let j = i + 1; j < ids.length; j++) {
      const b = ids[j]!
      const labelB = labels.get(b)
      if (labelB === undefined) continue
      const domainA = opts.domains?.get(a)
      const domainB = opts.domains?.get(b)
      const crossFolder = domainA !== undefined && domainB !== undefined && domainA !== domainB
      if (labelB === labelA && !crossFolder) continue
      if (linked.has(`${a}\u0000${b}`) || linked.has(`${b}\u0000${a}`)) continue
      const shared: string[] = []
      for (const neighbour of adj.get(b) ?? []) {
        if (sideA.has(neighbour) && neighbour !== a && neighbour !== b) shared.push(neighbour)
      }
      if (shared.length === 0) continue
      const dismissedAt = opts.dismissed?.get(synthesisPairKey(a, b))
      if (dismissedAt !== undefined && dismissalHolds(dismissedAt, now)) continue
      rows.push({
        from: a,
        to: b,
        shared: shared.sort(),
        sharedCount: shared.length,
      })
    }
  }
  const ordered = rows.sort(
    (x, y) =>
      y.sharedCount - x.sharedCount ||
      (x.from < y.from ? -1 : x.from > y.from ? 1 : x.to < y.to ? -1 : 1),
  )
  return { rows: ordered.slice(0, SYNTHESIS_ROW_CAP), total: ordered.length }
}
