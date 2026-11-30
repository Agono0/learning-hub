/**
 * What two pages share (spec 05 KNW-203): the pages that link to both, the tags they both carry,
 * and a page that would bridge them if it linked to the other side too.
 *
 * AS-BUILT note: the neighbour half already lives in `pages/graph-analysis.ts` as
 * `commonNeighbours`, and the clusters come from `pages/graph-clusters.ts`. This module adds the
 * two halves the spec names and keeps the suggestion a suggestion: nothing here writes a link.
 * Pure and deterministic: same graph, labels and tags give the same answer.
 */
import type { LinkGraph } from './link-graph'
import { REPORT_ROW_CAP, undirectedAdjacency } from './graph-analysis'
import { tagNameKey } from './tag-names'

export interface SharedTagRow {
  /** The comparison key: case folded, Arabic marks and tatweel removed. */
  key: string
  /** The spelling kept for display, from the first page. */
  label: string
}

/**
 * Tags both pages carry (KNW-203 rule 2). Compared on the tag key, so a tag written with Arabic
 * diacritics matches the same tag without them. Capped at the report row cap with a true count.
 */
export function sharedTags(
  a: readonly string[],
  b: readonly string[],
): { rows: SharedTagRow[]; total: number } {
  const first = new Map<string, string>()
  for (const tag of a) {
    const key = tagNameKey(tag)
    if (key.length > 0 && !first.has(key)) first.set(key, tag.trim())
  }
  const seen = new Set<string>()
  const rows: SharedTagRow[] = []
  for (const tag of b) {
    const key = tagNameKey(tag)
    const label = first.get(key)
    if (label === undefined || seen.has(key)) continue
    seen.add(key)
    rows.push({ key, label })
  }
  rows.sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0))
  return { rows: rows.slice(0, REPORT_ROW_CAP), total: rows.length }
}

export interface BridgeSuggestion {
  id: string
  /** The side of the pair this page already links to; accepting adds the link to the other side. */
  linksTo: 'from' | 'to'
  /** How many pages of the other side's cluster this page already links to. */
  sharedNeighbours: number
  /** How many pages sit in the cluster the candidate and the other side share. */
  clusterSize: number
}

/**
 * Pages that would bridge the pair (KNW-203 rule 3): a page that links to one side and sits in the
 * cluster of the other side. Ranked by how much of that cluster it already reaches, then by id, and
 * capped so the panel offers a few candidates rather than the whole graph.
 */
export function suggestBridges(
  graph: LinkGraph,
  from: string,
  to: string,
  labels: ReadonlyMap<string, string>,
  limit = 3,
): BridgeSuggestion[] {
  if (from === to) return []
  const adj = undirectedAdjacency(graph)
  const side = (id: string) => adj.get(id) ?? new Set<string>()
  const fromSide = side(from)
  const toSide = side(to)
  const fromLabel = labels.get(from)
  const toLabel = labels.get(to)
  const clusterOf = (label: string | undefined): Set<string> => {
    const ids = new Set<string>()
    if (label === undefined) return ids
    for (const [id, value] of labels) if (value === label) ids.add(id)
    return ids
  }
  const out: BridgeSuggestion[] = []
  const consider = (
    candidate: string,
    linksTo: 'from' | 'to',
    other: Set<string>,
    otherLabel: string | undefined,
  ) => {
    if (candidate === from || candidate === to) return
    if (other.has(candidate)) return
    const label = labels.get(candidate)
    if (label === undefined || label !== otherLabel) return
    const cluster = clusterOf(label)
    let shared = 0
    for (const neighbour of side(candidate)) if (cluster.has(neighbour)) shared++
    out.push({ id: candidate, linksTo, sharedNeighbours: shared, clusterSize: cluster.size })
  }
  for (const candidate of fromSide) consider(candidate, 'from', toSide, toLabel)
  for (const candidate of toSide) consider(candidate, 'to', fromSide, fromLabel)
  const seen = new Set<string>()
  const unique = out.filter((row) => {
    if (seen.has(row.id)) return false
    seen.add(row.id)
    return true
  })
  return unique
    .sort(
      (x, y) =>
        y.sharedNeighbours - x.sharedNeighbours ||
        y.clusterSize - x.clusterSize ||
        (x.id < y.id ? -1 : 1),
    )
    .slice(0, limit)
}
