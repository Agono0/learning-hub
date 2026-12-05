/**
 * Graph edges and their kinds (spec 05 KNW-530). Pure: callers pass the rows they hold and get back
 * the edges the graph draws, so the API, the panel and a test agree on the same numbers.
 *
 * Rules, all from KNW-530:
 *   - a link comes from text, a relation from a property, an embed from an embedded block;
 *   - the kind is part of an edge's identity, so two kinds between the same pair stay two edges and
 *     a second copy of the same kind collapses to one;
 *   - a relation edge carries its property name, a link or embed edge carries none;
 *   - removing the source removes every edge it wrote;
 *   - the list of kinds is closed: a new kind needs an entry here, a label key and a test.
 */

export const EDGE_KINDS = ['link', 'relation', 'embed'] as const

export type EdgeKind = (typeof EDGE_KINDS)[number]

export interface GraphEdge {
  /** Stable identity: source, target, kind and property name. */
  id: string
  sourceId: string
  targetId: string
  kind: EdgeKind
  /** Property name on a relation edge, empty on link and embed edges. */
  propertyName: string
  /** True on the reverse of a two-way relation. A virtual edge is drawn, never stored. */
  virtual: boolean
}

export interface EdgeInput {
  sourceId: string
  targetId: string
  kind: EdgeKind
  /** Required on a relation edge, ignored on the others. */
  propertyName?: string
  virtual?: boolean
}

const SEP = '\u0000'

export function isEdgeKind(value: string): value is EdgeKind {
  return (EDGE_KINDS as readonly string[]).includes(value)
}

/** Source, target, kind and property name; a virtual edge keeps its stored edge's identity. */
export function edgeId(
  sourceId: string,
  targetId: string,
  kind: EdgeKind,
  propertyName = '',
): string {
  return [sourceId, targetId, kind, kind === 'relation' ? propertyName : ''].join(SEP)
}

export function makeEdge(input: EdgeInput): GraphEdge {
  const propertyName = input.kind === 'relation' ? (input.propertyName ?? '') : ''
  return {
    id: edgeId(input.sourceId, input.targetId, input.kind, propertyName),
    sourceId: input.sourceId,
    targetId: input.targetId,
    kind: input.kind,
    propertyName,
    virtual: input.virtual ?? false,
  }
}

/** One edge per identity, first one wins, order kept. A virtual edge never replaces a stored one. */
export function dedupeEdges(edges: readonly GraphEdge[]): GraphEdge[] {
  const seen = new Map<string, GraphEdge>()
  for (const edge of edges) {
    const held = seen.get(edge.id)
    if (!held) {
      seen.set(edge.id, edge)
      continue
    }
    if (held.virtual && !edge.virtual) seen.set(edge.id, edge)
  }
  return [...seen.values()]
}

/** `null` means every kind, which is the graph's default state. */
export function filterByKind(edges: readonly GraphEdge[], kind: EdgeKind | null): GraphEdge[] {
  if (kind === null) return [...edges]
  return edges.filter((e) => e.kind === kind)
}

/** A count for every kind in the closed list, zero included, so the panel never shows a gap. */
export function countByKind(edges: readonly GraphEdge[]): Record<EdgeKind, number> {
  const counts = Object.fromEntries(EDGE_KINDS.map((k) => [k, 0])) as Record<EdgeKind, number>
  for (const edge of edges) counts[edge.kind] += 1
  return counts
}

/** Rule 6: removing the source removes every edge it wrote, stored or virtual. */
export function withoutSource(edges: readonly GraphEdge[], sourceId: string): GraphEdge[] {
  return edges.filter((e) => e.sourceId !== sourceId)
}

/** The catalog key for a kind's label; labels are translated, never literal here. */
export function edgeLabelKey(kind: EdgeKind): string {
  return `edge.kind.${kind}`
}

/** The key for the filter entry that shows every kind. */
export const EDGE_FILTER_ALL_KEY = 'edge.filter.all'

/** Labels for the whole closed list, so a new kind without a label is a test failure. */
export function edgeLabelKeys(): string[] {
  return [...EDGE_KINDS.map(edgeLabelKey), EDGE_FILTER_ALL_KEY]
}
