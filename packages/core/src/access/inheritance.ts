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

/**
 * The second ceiling: you cannot grant more than you hold (PRM-002 rule 5, PRM-004). The inherited
 * ceiling above is computed for the GRANTEE, so on its own it would let a viewer grant admin to a
 * colleague whose inherited role is nothing. This is the check that stops that.
 */
export type GranterRefusal = 'grant_forbidden' | 'grant_above_self'

export type GranterDecision =
  { ok: true } | { ok: false; code: GranterRefusal; granterRole: BuiltinRole | null }

export function decideGranterAuthority(input: {
  /** The writer's own effective role on the page, or null when they cannot read it. */
  granterRole: BuiltinRole | null
  requestedRole: BuiltinRole
  requestedEffect: GrantEffect
}): GranterDecision {
  // Managing who can open a page is an admin action; a deny is still a change to the share.
  if (input.granterRole === null || roleRank(input.granterRole) < roleRank('admin')) {
    return { ok: false, code: 'grant_forbidden', granterRole: input.granterRole }
  }
  // An owner holds everything, and an equal role is not a widening.
  if (input.granterRole === 'owner') return { ok: true }
  if (roleRank(input.requestedRole) > roleRank(input.granterRole)) {
    return { ok: false, code: 'grant_above_self', granterRole: input.granterRole }
  }
  return { ok: true }
}

/** Thrown when the writer cannot make this grant at all. */
export class GranterRefused extends Error {
  readonly code: GranterRefusal
  readonly granterRole: BuiltinRole | null

  constructor(code: GranterRefusal, granterRole: BuiltinRole | null) {
    super(
      code === 'grant_above_self'
        ? 'You cannot give someone more access than you have yourself'
        : 'Only an admin of this page can change who can open it',
    )
    this.name = 'GranterRefused'
    this.code = code
    this.granterRole = granterRole
  }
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
