/**
 * Inheritance limits on a grant (PRM-084). One pure function, no database handle, no clock.
 *
 * A page may narrow access within what the page above it gives, and may not widen past it. The
 * ceiling is the role the principal already inherits from the pages above, not the role the parent
 * carries for somebody else: a child grant for one person is judged against what that person can
 * reach from above, so sharing a page with a new person whose parent is shared with nobody is the
 * ordinary case and is allowed.
 *
 * Two refusals, and the codes are the API's (PRM-084 "API and events"):
 *
 *   above_parent           the requested role is wider than the inherited one. Narrowing and an
 *                          equal role pass; so does any deny, which is always a narrowing.
 *   conflicts_with_parent  the page above denies this principal and the request allows them. The
 *                          pair cannot both hold, and the dialog shows both rows so the admin can fix
 *                          the parent rather than fight the child.
 */
import type { BuiltinRole } from '../workspace/capabilities'
import { roleRank, type GrantEffect, type GrantScope } from './effective-role'

export type InheritanceRefusal = 'above_parent' | 'conflicts_with_parent'

export type InheritanceDecision =
  { ok: true } | { ok: false; code: InheritanceRefusal; parentRole: BuiltinRole | null }

export interface InheritedGrantInput {
  /** What the pages above give this principal, or null when they give nothing. */
  inheritedRole: BuiltinRole | null
  /** True when a deny row above this page names this principal. */
  inheritedDenied: boolean
  requestedRole: BuiltinRole
  requestedEffect: GrantEffect
  /** `page` and `tree` are judged the same way: a tree is its root's grant for this purpose. */
  requestedScope: GrantScope
}

export function decideInheritedGrant(input: InheritedGrantInput): InheritanceDecision {
  // A deny never widens: it is the one write that can only take access away.
  if (input.requestedEffect === 'deny') return { ok: true }
  // Nothing above to exceed. The first grant on a branch sets the branch's ceiling.
  if (input.inheritedRole === null) {
    return input.inheritedDenied
      ? { ok: false, code: 'conflicts_with_parent', parentRole: null }
      : { ok: true }
  }
  if (input.inheritedDenied) return { ok: false, code: 'conflicts_with_parent', parentRole: null }
  if (roleRank(input.requestedRole) > roleRank(input.inheritedRole)) {
    return { ok: false, code: 'above_parent', parentRole: input.inheritedRole }
  }
  return { ok: true }
}

/** Thrown by the write path so the handler can answer with the code and the parent's role. */
export class PageGrantRefused extends Error {
  readonly code: InheritanceRefusal
  readonly parentRole: BuiltinRole | null
  readonly parentPageId: string | null

  constructor(
    code: InheritanceRefusal,
    parentRole: BuiltinRole | null,
    parentPageId: string | null,
  ) {
    super(
      code === 'above_parent'
        ? 'A page cannot give more than the page above it gives'
        : 'The page above denies this person, so this page cannot allow them',
    )
    this.name = 'PageGrantRefused'
    this.code = code
    this.parentRole = parentRole
    this.parentPageId = parentPageId
  }
}
