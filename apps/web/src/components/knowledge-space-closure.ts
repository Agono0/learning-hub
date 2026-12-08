/**
 * The closure of a learner's next step, for the Knowledge Space studio.
 *
 * `packages/core/src/knowledge-space/closure.ts` computes C(S), the smallest valid knowledge
 * state containing an item set, and the base of a space, the states every other state is a
 * union of. Both had tests and no caller. The studio is the surface they were written for: it
 * already lists every state in the lattice and marks the one the assessment settled on, so the
 * two things a learner can act on are "what does learning this item actually give me" and "how
 * few states is this space built from".
 */
import { computeKnowledgeSpaceBase, computeStateClosure } from '@learning-hub/core/knowledge-space'
import type { KnowledgeStructure } from '@learning-hub/core/knowledge-space'

export interface ClosureRow {
  /** An item the learner does not hold yet. */
  itemId: string
  /** The state learning it lands them in: C(held + item), not a guess at the size of it. */
  stateId: string
  level: number
}

/**
 * One row per item the learner could learn next, capped so the panel stays a panel.
 * Before an assessment session exists the learner holds nothing, and the empty state is what
 * the rows are computed from.
 */
export function closureRows(
  structure: KnowledgeStructure | null | undefined,
  currentStateId: string | null | undefined,
  limit = 3,
): ClosureRow[] {
  const states = structure?.states ?? []
  if (!structure || states.length === 0) return []
  const current =
    states.find((s) => s.stateId === currentStateId) ??
    states.find((s) => s.level === 0) ??
    states[0]
  if (!current) return []
  const held = new Set(current.itemIds)
  return (structure.domainItems ?? [])
    .filter((item) => !held.has(item.id))
    .slice(0, limit)
    .map((item) => {
      const next = computeStateClosure([...current.itemIds, item.id], structure)
      return { itemId: item.id, stateId: next.stateId, level: next.level }
    })
}

/** How many states the space is built from: its union-irreducible states. */
export function baseStateCount(structure: KnowledgeStructure | null | undefined): number {
  if (!structure || (structure.states ?? []).length === 0) return 0
  return computeKnowledgeSpaceBase(structure).length
}
