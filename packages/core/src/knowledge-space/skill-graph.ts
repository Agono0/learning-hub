/**
 * Subject skill graph (spec 05.26 KNW-351).
 *
 * A node has a title up to 120 characters, a description up to 1000 and a
 * stable id that is never reused. An edge reads A is needed before B and is
 * stored as a directed pair. A node may link to pages, cards and sources that
 * teach or test it. A subject holds at most 2000 nodes and 8000 edges. Self
 * edges and duplicate edges are refused. An edge that skips a level, where a
 * longer path already exists, is flagged redundant but kept until removed.
 * Deleting a node asks what to do with its edges. Titles are unique within a
 * subject by the normalized form.
 *
 * Pure: the caller supplies the nodes and edges.
 */
import { normalizePageTarget } from '../pages/links'

export const NODE_TITLE_LIMIT = 120
export const NODE_DESCRIPTION_LIMIT = 1000
export const NODE_LIMIT = 2000
export const EDGE_LIMIT = 8000

export interface SkillNode {
  id: string
  subjectId: string
  title: string
  description?: string
  teaches?: readonly { kind: 'page' | 'card' | 'source'; id: string }[]
  tests?: readonly { kind: 'page' | 'card' | 'source'; id: string }[]
}

export interface SkillEdge {
  subjectId: string
  from: string
  to: string
}

export type NodeCheck =
  | { ok: true; title: string; normalized: string }
  | {
      ok: false
      refused:
        'empty-title' | 'title-too-long' | 'description-too-long' | 'too-many-nodes' | 'title-clash'
    }

export function checkNode(input: {
  title: string
  description?: string
  subjectId: string
  existing: readonly SkillNode[]
  selfId?: string
}): NodeCheck {
  const title = input.title.trim()
  if (title === '') return { ok: false, refused: 'empty-title' }
  if ([...title].length > NODE_TITLE_LIMIT) return { ok: false, refused: 'title-too-long' }
  if ([...(input.description ?? '')].length > NODE_DESCRIPTION_LIMIT)
    return { ok: false, refused: 'description-too-long' }
  const own = input.existing.filter((n) => n.subjectId === input.subjectId)
  if (!input.selfId && own.length >= NODE_LIMIT) return { ok: false, refused: 'too-many-nodes' }
  const normalized = normalizePageTarget(title)
  const clash = own.some(
    (n) => n.id !== input.selfId && normalizePageTarget(n.title) === normalized,
  )
  if (clash) return { ok: false, refused: 'title-clash' }
  return { ok: true, title, normalized }
}

export type EdgeCheck =
  | { ok: true; redundant: boolean }
  | { ok: false; refused: 'self-edge' | 'duplicate' | 'missing-node' | 'too-many-edges' }

function reaches(edges: readonly SkillEdge[], from: string, to: string): boolean {
  const seen = new Set<string>()
  const stack = [from]
  while (stack.length > 0) {
    const at = stack.pop()!
    if (at === to) return true
    if (seen.has(at)) continue
    seen.add(at)
    for (const e of edges) if (e.from === at) stack.push(e.to)
  }
  return false
}

/** Adds one edge: no self edge, no duplicate, and a longer path already there makes it redundant but keeps it. */
export function addEdge(input: {
  from: string
  to: string
  subjectId: string
  nodes: readonly SkillNode[]
  edges: readonly SkillEdge[]
}): EdgeCheck {
  if (input.from === input.to) return { ok: false, refused: 'self-edge' }
  const ids = new Set(input.nodes.filter((n) => n.subjectId === input.subjectId).map((n) => n.id))
  if (!ids.has(input.from) || !ids.has(input.to)) return { ok: false, refused: 'missing-node' }
  const own = input.edges.filter((e) => e.subjectId === input.subjectId)
  if (own.some((e) => e.from === input.from && e.to === input.to))
    return { ok: false, refused: 'duplicate' }
  if (own.length >= EDGE_LIMIT) return { ok: false, refused: 'too-many-edges' }
  return { ok: true, redundant: reaches(own, input.from, input.to) }
}

/** True when adding from -> to would close a loop: `to` already leads back to `from`. A prerequisite graph is a DAG. */
export function wouldCycle(edges: readonly SkillEdge[], from: string, to: string): boolean {
  return reaches(edges, to, from)
}

/** The edges that skip a level: another path from the same start to the same end already exists. Flagged, never removed. */
export function redundantEdges(edges: readonly SkillEdge[]): SkillEdge[] {
  return edges.filter((e) =>
    reaches(
      edges.filter((o) => o !== e),
      e.from,
      e.to,
    ),
  )
}

export type DeletePlan =
  { action: 'reconnect'; edges: SkillEdge[] } | { action: 'remove'; edges: SkillEdge[] }

/** Deleting a node asks what to do: reconnect its parents to its children, or remove its edges. */
export function deleteNode(input: {
  nodeId: string
  subjectId: string
  edges: readonly SkillEdge[]
  choice: 'reconnect' | 'remove'
}): DeletePlan {
  const parents = input.edges.filter((e) => e.to === input.nodeId).map((e) => e.from)
  const children = input.edges.filter((e) => e.from === input.nodeId).map((e) => e.to)
  const kept = input.edges.filter((e) => e.from !== input.nodeId && e.to !== input.nodeId)
  if (input.choice === 'remove') return { action: 'remove', edges: kept }
  const seen = new Set(kept.map((e) => `${e.from}\u0000${e.to}`))
  const added: SkillEdge[] = []
  for (const p of parents)
    for (const c of children) {
      const k = `${p}\u0000${c}`
      if (p !== c && !seen.has(k)) {
        seen.add(k)
        added.push({ subjectId: input.subjectId, from: p, to: c })
      }
    }
  return { action: 'reconnect', edges: [...kept, ...added] }
}

/** A node's prerequisites: everything that reaches it by an edge. */
export function prerequisites(nodeId: string, edges: readonly SkillEdge[]): string[] {
  const out: string[] = []
  const queue = edges.filter((e) => e.to === nodeId).map((e) => e.from)
  const seen = new Set<string>()
  for (let i = 0; i < queue.length; i += 1) {
    const at = queue[i]!
    if (seen.has(at)) continue
    seen.add(at)
    out.push(at)
    for (const e of edges) if (e.to === at) queue.push(e.from)
  }
  return out
}
