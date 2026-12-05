/**
 * Effective role on a page (PRM-004, PRM-005, PRM-006, PRM-008). One pure
 * function: no database handle, no clock, no environment. The caller passes
 * `nowMs` so an expired grant is ignored at read time without a cleanup job
 * (PRM-004 rule 6).
 *
 * Resolution order (PRM-006 rule 1): page deny, page allow, tree deny, tree
 * allow, workspace allow, default deny. A tree grant is a grant that sits on an
 * ANCESTOR of the page; the nearest ancestor that names the principal decides,
 * so a descendant that sets its own grant overrides a broader one (PRM-004
 * rule 4).
 *
 * As built: workspace roles and capabilities live in `../workspace/` (ADX-002).
 * This file adds the page scope on top of them and does not replace them.
 */
import { BUILTIN_ROLES, type BuiltinRole } from '../workspace/capabilities'

export const MAX_ANCESTOR_DEPTH = 64

export type GrantScope = 'page' | 'tree'
export type GrantEffect = 'allow' | 'deny'
export type PrincipalKind = 'user' | 'group'

export interface PageGrant {
  id: string
  /** `page` applies to `pageId` only; `tree` applies to `pageId` and its descendants. */
  scope: GrantScope
  pageId: string
  principalKind: PrincipalKind
  principalId: string
  role: BuiltinRole
  effect: GrantEffect
  /** Absolute epoch ms, or null for no expiry. */
  expiresAtMs: number | null
  /** True when the page the grant names is in the trash (PRM-004 rule 5). */
  pageTrashed?: boolean
}

export interface EffectiveRoleInput {
  principalId: string
  /** Groups the principal belongs to at read time (PRM-008 rule 1). */
  groupIds: readonly string[]
  /** The principal's workspace role, or null for a guest or a non member. */
  workspaceRole: BuiltinRole | null
  pageId: string
  /** Ancestor page ids from the parent up to the root, nearest first. */
  ancestorIds: readonly string[]
  grants: readonly PageGrant[]
  nowMs: number
}

export type RoleSource = 'page' | 'tree' | 'workspace' | 'none'

export interface EffectiveRole {
  role: BuiltinRole | null
  source: RoleSource
  /** The grant that decided, or null for the workspace role and for no access. */
  grantId: string | null
  /** True when an explicit deny decided. */
  denied: boolean
}

export type EffectiveRoleError = 'ancestor_depth_exceeded'

const NONE: EffectiveRole = { role: null, source: 'none', grantId: null, denied: false }

/** Higher is wider. An unknown role string is not in the list and gets -1. */
export function roleRank(role: string): number {
  const i = (BUILTIN_ROLES as readonly string[]).indexOf(role)
  return i < 0 ? -1 : BUILTIN_ROLES.length - i
}

export function maxRole(a: BuiltinRole, b: BuiltinRole): BuiltinRole {
  return roleRank(a) >= roleRank(b) ? a : b
}

function live(g: PageGrant, nowMs: number): boolean {
  if (g.pageTrashed) return false
  if (g.expiresAtMs !== null && g.expiresAtMs <= nowMs) return false
  // A stored role we do not know is no access, never the nearest known role (PRM-002 rule 3).
  return roleRank(g.role) >= 0
}

function mine(g: PageGrant, input: EffectiveRoleInput): boolean {
  if (g.principalKind === 'user') return g.principalId === input.principalId
  return input.groupIds.includes(g.principalId)
}

/**
 * Decide one level (a page, or one ancestor). Returns null when no live grant at
 * the level names the principal. A deny at the level wins over any allow at the
 * same level (PRM-006). Among allows, a direct grant and a group grant resolve to
 * the higher role (PRM-008 rule 2).
 */
function decideLevel(
  grants: readonly PageGrant[],
  input: EffectiveRoleInput,
  source: 'page' | 'tree',
): EffectiveRole | null {
  const here = grants.filter((g) => live(g, input.nowMs) && mine(g, input))
  if (here.length === 0) return null
  const deny =
    here.find((g) => g.effect === 'deny' && g.principalKind === 'user') ??
    here.find((g) => g.effect === 'deny')
  if (deny) return { role: null, source, grantId: deny.id, denied: true }
  let best = here[0]!
  for (const g of here) {
    const higher = roleRank(g.role) > roleRank(best.role)
    // Equal role: a direct grant is reported over a group grant so the dialog names a person.
    const direct = roleRank(g.role) === roleRank(best.role) && g.principalKind === 'user'
    if (higher || (direct && best.principalKind === 'group')) best = g
  }
  return { role: best.role, source, grantId: best.id, denied: false }
}

export function effectiveRole(input: EffectiveRoleInput): EffectiveRole | EffectiveRoleError {
  if (input.ancestorIds.length > MAX_ANCESTOR_DEPTH) return 'ancestor_depth_exceeded'
  // A cycle in the tree returns the deny result (PRM-005 rule 6).
  const seen = new Set<string>([input.pageId])
  for (const id of input.ancestorIds) {
    if (seen.has(id)) return { role: null, source: 'none', grantId: null, denied: true }
    seen.add(id)
  }

  const pageLevel = decideLevel(
    input.grants.filter((g) => g.scope === 'page' && g.pageId === input.pageId),
    input,
    'page',
  )
  if (pageLevel) return pageLevel
  // A tree grant on the page itself also covers the page.
  const ownTree = decideLevel(
    input.grants.filter((g) => g.scope === 'tree' && g.pageId === input.pageId),
    input,
    'tree',
  )
  if (ownTree) return ownTree

  for (const ancestor of input.ancestorIds) {
    const level = decideLevel(
      input.grants.filter((g) => g.scope === 'tree' && g.pageId === ancestor),
      input,
      'tree',
    )
    if (level) return level
  }

  if (input.workspaceRole !== null && roleRank(input.workspaceRole) >= 0) {
    return { role: input.workspaceRole, source: 'workspace', grantId: null, denied: false }
  }
  return NONE
}

/** The role or null: the shape most callers want. A typed error is treated as no access. */
export function roleOrNull(input: EffectiveRoleInput): BuiltinRole | null {
  const r = effectiveRole(input)
  return typeof r === 'string' ? null : r.role
}

/**
 * Write-time check for PRM-004 rule 3: the workspace root page cannot carry a
 * page grant narrower than the workspace role for the same principal.
 */
export function rootGrantAllowed(input: {
  isRootPage: boolean
  workspaceRole: BuiltinRole | null
  grantRole: BuiltinRole
  effect: GrantEffect
}): boolean {
  if (!input.isRootPage) return true
  if (input.workspaceRole === null) return input.effect === 'allow'
  if (input.effect === 'deny') return false
  return roleRank(input.grantRole) >= roleRank(input.workspaceRole)
}

/**
 * PRM-007 rule 2: a guest is never granted editor or above on the workspace
 * root, and a guest holds page or tree grants only.
 */
export function guestGrantAllowed(input: { isRootPage: boolean; grantRole: BuiltinRole }): boolean {
  if (input.isRootPage && roleRank(input.grantRole) >= roleRank('editor')) return false
  return roleRank(input.grantRole) >= 0
}

/** PRM-008 rule 5: unique per workspace, case insensitive, not blank after trimming. */
export function groupNameKey(name: string): string | null {
  const t = name.trim().replace(/\s+/g, ' ')
  return t === '' ? null : t.toLowerCase()
}
