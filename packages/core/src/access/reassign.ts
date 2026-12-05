/**
 * Content reassignment on member removal (spec 11 PRM-103).
 *
 * Nothing a person made is deleted when they leave and nothing is left owned by
 * a principal with no access (rule 2: the content ids never change, only the
 * owner, so every link keeps working). The decision is pure: the repo loads the
 * candidates and applies the plan inside the removal transaction.
 *
 * Rule 4 is the exception the plan has to name out loud: content that sits in
 * ANOTHER member's private section is not the removed member's to hand over, so
 * it is refused and listed for a manual decision instead of moved silently.
 */

export type ReassignKind = 'pages' | 'decks' | 'courses'

export interface ReassignCandidate {
  kind: ReassignKind
  id: string
  /** Who owns the private section the content sits in, when that is not the removed member. */
  privateSectionOwnerId?: string | null
}

export interface ReassignPlan {
  /** Content the removal moves to the target, in the order it was listed. */
  moves: ReassignCandidate[]
  /** Content left where it is, with the reason, for the admin's manual decision. */
  blocked: { kind: ReassignKind; id: string; reason: string }[]
  /** Rule 5: the audit event carries counts per content type, never every id. */
  counts: Record<ReassignKind, number>
  total: number
}

export type ReassignDecision = { ok: true; plan: ReassignPlan } | { ok: false; reason: string }

const KINDS: ReassignKind[] = ['pages', 'decks', 'courses']

function emptyCounts(): Record<ReassignKind, number> {
  return { pages: 0, decks: 0, courses: 0 }
}

/**
 * Rule 1: the removal dialog needs a target before it can confirm, so a removal
 * without one never reaches the repo with content to move.
 */
export function planReassignment(input: {
  removedPrincipalId: string
  targetPrincipalId?: string | null
  candidates: ReassignCandidate[]
}): ReassignDecision {
  const target = input.targetPrincipalId?.trim() || null
  if (!target) {
    return {
      ok: false,
      reason: 'choose who takes over this member’s content before removing them',
    }
  }
  if (target === input.removedPrincipalId) {
    return { ok: false, reason: 'content cannot be reassigned to the member being removed' }
  }
  const moves: ReassignCandidate[] = []
  const blocked: ReassignPlan['blocked'] = []
  const counts = emptyCounts()
  for (const candidate of input.candidates) {
    counts[candidate.kind] += 1
    const section = candidate.privateSectionOwnerId ?? null
    if (section && section !== input.removedPrincipalId) {
      blocked.push({
        kind: candidate.kind,
        id: candidate.id,
        reason: 'sits in another member’s private section, so it is not this member’s to move',
      })
      continue
    }
    moves.push(candidate)
  }
  return {
    ok: true,
    plan: { moves, blocked, counts, total: KINDS.reduce((sum, kind) => sum + counts[kind], 0) },
  }
}

/** The audit summary PRM-103 rule 5 asks for: counts per type, never the ids. */
export function reassignmentSummary(plan: ReassignPlan): Record<string, number> {
  return {
    pages: plan.counts.pages,
    decks: plan.counts.decks,
    courses: plan.counts.courses,
    blocked: plan.blocked.length,
  }
}
