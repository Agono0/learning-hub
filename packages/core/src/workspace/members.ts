/**
 * The member list and role changes (ADX-001, spec 15.4).
 *
 * An admin sees every member with role, state, last activity DATE (never
 * live presence, rule 2) and pending invite, and can change a role or remove
 * a member — while private page content stays unreadable through this
 * surface (rule 3: no links to private pages exist here at all, and a direct
 * request is refused by the normal page read path).
 *
 * The guards that keep a workspace governable:
 *
 * - nobody can change their OWN role up, and an owner cannot change it at all (transfer
 *   ownership instead). An admin may lower their own role (PRM-105) only while at least one
 *   other active admin remains, so the workspace is never left without someone who can
 *   restore access;
 * - a change that would leave the workspace with NO owner is refused with a
 *   message naming the fix (rule 6);
 * - a role change is one confirmed action that names the member and the new
 *   role, and it is audited with actor, target, old and new value (rules 5
 *   and 10) — the audit write is the repo's job, this module decides;
 * - the list paginates with the shared cursor contract and sorts by role
 *   then name by default (rule 8).
 */

import { BUILTIN_ROLES, ROLE_LADDER, type BuiltinRole } from './capabilities'

/**
 * PRM-108: `deleted` joins the states a member row can hold. Every decision that
 * reads a state treats it as no access, and only a re-invite moves a row out of it.
 */
export type MemberState = 'active' | 'invited' | 'suspended' | 'deleted'

export interface MemberRow {
  id: string
  workspaceId: string
  /** The member's address; shown as authored, never used for presence. */
  email: string
  displayName: string
  role: string
  state: MemberState
  /** Date-only string (rule 2): never a timestamp, never "online now". */
  lastActivityDate: string | null
  joinedAt: string | null
}

export interface PendingInviteRow {
  id: string
  email: string
  role: string
  invitedAt: string
}

export interface MemberListEntry extends MemberRow {
  /** Whether the member counts as a billable seat today (ENT-004). */
  countsAsSeat: boolean
  pendingInvite: PendingInviteRow | null
  /**
   * MXP-001: the day access lapses on its own, `YYYY-MM-DD`, or null/absent when it does not.
   * The rules for setting it live in `membership-end-date.ts`.
   */
  endsAt?: string | null
}

/** Sort order for the list (rule 8): widest role first, then name. */
export function compareMembers(a: MemberListEntry, b: MemberListEntry): number {
  const ra = ROLE_LADDER.indexOf(a.role as BuiltinRole)
  const rb = ROLE_LADDER.indexOf(b.role as BuiltinRole)
  const byRole = (ra === -1 ? ROLE_LADDER.length : ra) - (rb === -1 ? ROLE_LADDER.length : rb)
  if (byRole !== 0) return byRole
  return a.displayName.localeCompare(b.displayName)
}

export type RoleChangeDecision =
  | {
      ok: true
      audit: {
        action: 'member.role.changed' | 'member.self_demoted'
        oldRole: string
        newRole: string
        self: boolean
      }
    }
  | { ok: false; reason: string }

/**
 * Decide a role change. `ownerCount` is the workspace's CURRENT number of
 * active owners, so the last-owner guard (rule 6) is decided here while the
 * repo holds the transaction open.
 */
export function decideRoleChange(input: {
  actor: MemberRow
  target: MemberRow
  newRole: string
  ownerCount: number
  /** Active admins other than the actor (PRM-105). Absent means none. */
  otherAdminCount?: number
}): RoleChangeDecision {
  const self = input.actor.id === input.target.id
  if (self) {
    if (input.actor.role !== 'admin') {
      return {
        ok: false,
        reason:
          input.actor.role === 'owner'
            ? 'you cannot change your own role as an owner; transfer ownership first (ownership panel)'
            : 'you cannot change your own role; another owner or admin must do that',
      }
    }
    const lower = BUILTIN_ROLES.includes(input.newRole as BuiltinRole)
      ? ROLE_LADDER.indexOf(input.newRole as BuiltinRole) >
        ROLE_LADDER.indexOf('admin' as BuiltinRole)
      : false
    if (!lower) {
      return { ok: false, reason: 'you can only lower your own role, and only to a built-in role' }
    }
    if ((input.otherAdminCount ?? 0) < 1) {
      return {
        ok: false,
        reason:
          'you are the last admin; make another member an admin first, then lower your own role. You cannot undo this yourself.',
      }
    }
  }
  if (!BUILTIN_ROLES.includes(input.newRole as BuiltinRole)) {
    return { ok: false, reason: `unknown role "${input.newRole}"` }
  }
  if (input.target.state !== 'active') {
    return {
      ok: false,
      reason: `only an active member's role can change; this member is ${input.target.state}`,
    }
  }
  if (input.target.role === 'owner' && input.newRole !== 'owner' && input.ownerCount <= 1) {
    return {
      ok: false,
      reason:
        'this is the last owner; transfer ownership to another member first (ownership panel), then change the role',
    }
  }
  if (input.newRole === input.target.role) {
    return { ok: false, reason: `the member already has the role ${input.newRole}` }
  }
  return {
    ok: true,
    audit: {
      action: self ? 'member.self_demoted' : 'member.role.changed',
      oldRole: input.target.role,
      newRole: input.newRole,
      self,
    },
  }
}

export interface CursorPage<T> {
  rows: T[]
  nextCursor: string | null
}

/**
 * Paginate a sorted list with the shared cursor contract (rule 8, PAPI-006):
 * the cursor is the zero-based offset, encoded so clients treat it as opaque.
 */
export function paginateMembers<T>(
  rows: readonly T[],
  opts: { cursor?: string | null; limit: number },
): CursorPage<T> {
  const limit = Math.max(1, Math.min(opts.limit, 200))
  let start = 0
  if (opts.cursor) {
    try {
      start = Number.parseInt(atob(opts.cursor), 10)
    } catch {
      start = 0
    }
  }
  const safeStart = Number.isFinite(start) && start >= 0 ? start : 0
  const page = rows.slice(safeStart, safeStart + limit)
  const next = safeStart + limit
  return {
    rows: page,
    nextCursor: next < rows.length ? btoa(String(next)) : null,
  }
}
