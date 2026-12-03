/**
 * Relation edits turned into edge changes (spec 05 KNW-531). Pure, so the server applies the same
 * diff in one transaction that a test can compute here.
 *
 * Rules, all from KNW-531:
 *   - setting a relation creates one edge per target;
 *   - clearing it deletes those edges;
 *   - changing the targets diffs and applies only the difference;
 *   - a two-way relation's reverse edge is virtual, never stored;
 *   - the diff is idempotent: applying it and diffing again changes nothing.
 */

import { type GraphEdge, dedupeEdges, makeEdge } from './edges'

export interface RelationEdit {
  /** The page that holds the property. */
  sourceId: string
  /** The property the relation comes from, shown on the edge. */
  propertyName: string
  /** The pages the property points at; empty clears the relation. */
  targets: readonly string[]
  /** Two-way relations draw the reverse edge as virtual; it is never written to storage. */
  twoWay: boolean
}

export interface EdgeDiff {
  added: GraphEdge[]
  removed: GraphEdge[]
  kept: GraphEdge[]
}

/** The edges one relation edit produces: one stored edge per target, plus the virtual reverse. */
export function relationEdges(edit: RelationEdit): GraphEdge[] {
  const edges: GraphEdge[] = []
  for (const targetId of new Set(edit.targets)) {
    edges.push(
      makeEdge({
        sourceId: edit.sourceId,
        targetId,
        kind: 'relation',
        propertyName: edit.propertyName,
      }),
    )
    if (edit.twoWay) {
      edges.push(
        makeEdge({
          sourceId: targetId,
          targetId: edit.sourceId,
          kind: 'relation',
          propertyName: edit.propertyName,
          virtual: true,
        }),
      )
    }
  }
  return dedupeEdges(edges)
}

/** Only stored edges are diffed; a virtual edge has no row to add or remove. */
export function storedEdges(edges: readonly GraphEdge[]): GraphEdge[] {
  return edges.filter((e) => !e.virtual)
}

/**
 * What changes between the edges a relation had and the edges it should have. Applying `removed` and
 * `added` leaves exactly `next`, and diffing the same list twice returns nothing to do.
 */
export function diffRelationEdges(
  previous: readonly GraphEdge[],
  next: readonly GraphEdge[],
): EdgeDiff {
  const before = new Map(storedEdges(previous).map((e) => [e.id, e]))
  const after = new Map(storedEdges(next).map((e) => [e.id, e]))
  const added: GraphEdge[] = []
  const removed: GraphEdge[] = []
  const kept: GraphEdge[] = []
  for (const [id, edge] of after) {
    if (before.has(id)) kept.push(edge)
    else added.push(edge)
  }
  for (const [id, edge] of before) {
    if (!after.has(id)) removed.push(edge)
  }
  return { added, removed, kept }
}

/** A relation pointing at a trashed page keeps its edge; the graph dims it instead of dropping it. */
export function markTrashedTargets(
  edges: readonly GraphEdge[],
  trashedIds: ReadonlySet<string>,
): (GraphEdge & { dimmed: boolean })[] {
  return edges.map((edge) => ({ ...edge, dimmed: trashedIds.has(edge.targetId) }))
}
