/**
 * Typed relations read from the other side (spec 05 KNW-182): the inverse label of every link type,
 * whether a relation is mutual, a contradiction that needs the person's attention, and a
 * prerequisite cycle that must never be dropped silently.
 *
 * Everything here is computed on read. Nothing is stored, so an edit on one side cannot leave a
 * stale warning behind. Labels are message keys with an English fallback, because the panel shows a
 * localized word and the body never shows the inverse at all (rule 6).
 */
import type { NoteLinkType } from '../types'

export interface LinkInverse {
  /** The type the relation reads as from the other side. */
  type: NoteLinkType
  /** The catalog key the panel localizes. */
  labelKey: string
  /** The English word, for a surface with no catalog or for tests. */
  fallback: string
  /** True when the stored type was not one of the six and fell back to `related` (rule 1). */
  unknown: boolean
}

/** The fixed inverse table (rule 1). `related` is its own inverse. */
const INVERSE: Record<NoteLinkType, { fallback: string }> = {
  related: { fallback: 'related' },
  supports: { fallback: 'supported by' },
  contradicts: { fallback: 'contradicted by' },
  refines: { fallback: 'refined by' },
  'parent-of': { fallback: 'child of' },
  prereq: { fallback: 'requires before' },
}

/** The word a relation reads as from the side that wrote it (rule 6). */
const FORWARD: Record<NoteLinkType, { fallback: string }> = {
  related: { fallback: 'related' },
  supports: { fallback: 'supports' },
  contradicts: { fallback: 'contradicts' },
  refines: { fallback: 'refines' },
  'parent-of': { fallback: 'parent of' },
  prereq: { fallback: 'requires before it' },
}

export const LINK_TYPES: readonly NoteLinkType[] = [
  'related',
  'supports',
  'contradicts',
  'refines',
  'parent-of',
  'prereq',
]

function isLinkType(value: unknown): value is NoteLinkType {
  return typeof value === 'string' && (LINK_TYPES as readonly string[]).includes(value)
}

/** The inverse of a type; an unknown type reads as `related` and says so. */
export function inverseOf(type: string | null | undefined): LinkInverse {
  const known = isLinkType(type)
  const resolved: NoteLinkType = known ? type : 'related'
  return {
    type: resolved,
    labelKey: `link.inverse.${resolved}`,
    fallback: INVERSE[resolved].fallback,
    unknown: !known && type !== null && type !== undefined,
  }
}

/** One stored relation, from the side it was written. */
export interface TypedRelation {
  from: string
  to: string
  type: NoteLinkType
}

export type RelationWarning = 'contradiction' | null

/** One row of a page's relations panel. */
export interface RelationRow {
  /** The page the panel belongs to. */
  pageId: string
  /** The page on the other end. */
  otherId: string
  /** The type as written on this side, or the inverse when only the other side wrote it. */
  type: NoteLinkType
  /** `out` when this page wrote the relation, `in` when it was read from the other side. */
  direction: 'out' | 'in'
  /** The label the panel shows: the type itself for `out`, the inverse for `in`. */
  labelKey: string
  fallback: string
  /** Both pages wrote the same type to each other (rule 2). */
  mutual: boolean
  /** Set when the pair carries contradictory types (rule 3). */
  warning: RelationWarning
  /** True when this page sits in a prerequisite cycle (rule 5). */
  cycle: boolean
}

/** Relation pairs where both pages wrote the same type (rule 7). */
export function mutualPairs(relations: readonly TypedRelation[]): number {
  const seen = new Set(
    relations.map((relation) => `${relation.from}\u0000${relation.to}\u0000${relation.type}`),
  )
  let count = 0
  for (const relation of relations)
    if (
      relation.from < relation.to &&
      seen.has(`${relation.to}\u0000${relation.from}\u0000${relation.type}`)
    )
      count += 1
  return count
}

export interface ContradictionPair {
  a: string
  b: string
  /** The type each side wrote, in the same order as the pair. */
  types: [NoteLinkType, NoteLinkType]
}

/**
 * Pairs where one page contradicts the other and the other says something else back (rule 3). The
 * pair is reported once, with `a` the page whose relation is `contradicts`.
 */
export function contradictionPairs(relations: readonly TypedRelation[]): ContradictionPair[] {
  const byPair = new Map<string, TypedRelation[]>()
  for (const relation of relations) {
    const [low, high] =
      relation.from < relation.to ? [relation.from, relation.to] : [relation.to, relation.from]
    const key = `${low}\u0000${high}`
    const list = byPair.get(key) ?? []
    list.push(relation)
    byPair.set(key, list)
  }
  const out: ContradictionPair[] = []
  for (const list of byPair.values()) {
    const forward = list.find((relation) => relation.type === 'contradicts')
    if (!forward) continue
    const back = list.find(
      (relation) => relation.from === forward.to && relation.to === forward.from,
    )
    if (!back || back.type === 'contradicts') continue
    out.push({ a: forward.from, b: forward.to, types: [forward.type, back.type] })
  }
  return out.sort((x, y) => (x.a < y.a ? -1 : x.a > y.a ? 1 : x.b < y.b ? -1 : 1))
}

/**
 * Every page that sits in a prerequisite cycle (rule 5). Strongly connected components over the
 * `prereq` edges only, iteratively, so a long chain cannot overflow the stack.
 */
export function prereqCycles(relations: readonly TypedRelation[]): Set<string> {
  const edges = new Map<string, string[]>()
  for (const relation of relations) {
    if (relation.type !== 'prereq') continue
    const list = edges.get(relation.from) ?? []
    if (!list.includes(relation.to)) list.push(relation.to)
    edges.set(relation.from, list)
    if (!edges.has(relation.to)) edges.set(relation.to, [])
  }
  const index = new Map<string, number>()
  const low = new Map<string, number>()
  const onStack = new Set<string>()
  const stack: string[] = []
  const inCycle = new Set<string>()
  let counter = 0

  for (const start of edges.keys()) {
    if (index.has(start)) continue
    const work: Array<{ node: string; next: number }> = [{ node: start, next: 0 }]
    index.set(start, counter)
    low.set(start, counter)
    counter += 1
    stack.push(start)
    onStack.add(start)
    while (work.length > 0) {
      const frame = work[work.length - 1]!
      const children = edges.get(frame.node) ?? []
      if (frame.next < children.length) {
        const child = children[frame.next]!
        frame.next += 1
        if (!index.has(child)) {
          index.set(child, counter)
          low.set(child, counter)
          counter += 1
          stack.push(child)
          onStack.add(child)
          work.push({ node: child, next: 0 })
        } else if (onStack.has(child)) {
          low.set(frame.node, Math.min(low.get(frame.node)!, index.get(child)!))
        }
        continue
      }
      work.pop()
      if (work.length > 0) {
        const parent = work[work.length - 1]!.node
        low.set(parent, Math.min(low.get(parent)!, low.get(frame.node)!))
      }
      if (low.get(frame.node) === index.get(frame.node)) {
        const component: string[] = []
        for (;;) {
          const node = stack.pop()!
          onStack.delete(node)
          component.push(node)
          if (node === frame.node) break
        }
        const selfLoop =
          component.length === 1 && (edges.get(component[0]!) ?? []).includes(component[0]!)
        if (component.length > 1 || selfLoop) for (const node of component) inCycle.add(node)
      }
    }
  }
  return inCycle
}

/**
 * The rows a page's relations panel shows (rules 2, 3, 5 and 6): relations this page wrote read as
 * their own type, relations only the other page wrote read as the inverse, and the markers say what
 * needs attention. The inverse never reaches the body, which is why this returns labels rather than
 * rewriting any text.
 */
export function relationRows(relations: readonly TypedRelation[], pageId: string): RelationRow[] {
  const cycles = prereqCycles(relations)
  const contradictions = new Set(
    contradictionPairs(relations).flatMap((pair) => [
      `${pair.a}\u0000${pair.b}`,
      `${pair.b}\u0000${pair.a}`,
    ]),
  )
  const out: RelationRow[] = []
  for (const relation of relations) {
    const outgoing = relation.from === pageId
    const incoming = relation.to === pageId
    if (!outgoing && !incoming) continue
    const otherId = outgoing ? relation.to : relation.from
    const inverse = inverseOf(relation.type)
    const mutual = relations.some(
      (other) =>
        other.from === relation.to &&
        other.to === relation.from &&
        other.type === relation.type &&
        relation.from !== relation.to,
    )
    out.push({
      pageId,
      otherId,
      type: relation.type,
      direction: outgoing ? 'out' : 'in',
      labelKey: outgoing ? `link.type.${inverse.type}` : inverse.labelKey,
      fallback: outgoing ? FORWARD[inverse.type].fallback : inverse.fallback,
      mutual,
      warning: contradictions.has(`${pageId}\u0000${otherId}`) ? 'contradiction' : null,
      cycle: cycles.has(pageId) && relation.type === 'prereq',
    })
  }
  // A pair both pages wrote with the same type reads once in each panel, on the outgoing row
  // (rule 2), so the incoming duplicate is dropped here rather than shown twice.
  const seenOut = new Set(
    out.filter((row) => row.direction === 'out').map((row) => row.otherId + row.type),
  )
  return out
    .filter((row) => row.direction === 'out' || !seenOut.has(row.otherId + row.type))
    .sort((x, y) => (x.otherId < y.otherId ? -1 : x.otherId > y.otherId ? 1 : 0))
}
