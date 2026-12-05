/**
 * Acting for someone else (spec 11.39, PRM-430, PRM-432, PRM-434, PRM-436, PRM-437).
 *
 * A delegation is a scoped grant, not a role. The delegate acts inside the listed permission ids for
 * a fixed window and never beyond the block list in ./delegation-blocks. The rules this module holds:
 *
 * - Both people must be members of the same workspace, and the scope may name only items in it.
 *   A personal workspace cannot delegate outward (PRM-437).
 * - The end date is required and the window is at most 90 days. There is no auto renewal. An
 *   extension is a new grant that needs a new acceptance (PRM-430, PRM-436).
 * - The delegate must accept an offer before it takes effect (PRM-430).
 * - Either side, an owner, the removal of the delegator or a suspension ends it. Ending takes effect
 *   at the next check, and items the delegate created stay (PRM-432).
 * - A denial under a delegation gives one of three codes and names no other delegation (PRM-434).
 * - Notices go to both people 48 hours before the end and at the end. An expired grant is kept 30
 *   days and then archived (PRM-436).
 *
 * Times are epoch milliseconds.
 */

import { firstBlockedInScope } from './delegation-blocks'

export const DELEGATION_MAX_MS = 90 * 24 * 60 * 60 * 1000
export const DELEGATION_DEFAULT_MS = 14 * 24 * 60 * 60 * 1000
export const EXPIRY_NOTICE_LEAD_MS = 48 * 60 * 60 * 1000
export const EXPIRED_RETENTION_MS = 30 * 24 * 60 * 60 * 1000

export type DelegationStatus = 'offered' | 'active' | 'ended' | 'expired'

export interface Delegation {
  readonly id: string
  readonly workspaceId: string
  readonly delegatorId: string
  readonly delegateId: string
  readonly scope: readonly string[]
  readonly startsAt: number
  readonly endsAt: number
  readonly reason: string
  readonly status: DelegationStatus
  readonly createdAt: number
  readonly acceptedAt: number | null
  readonly endedAt: number | null
  readonly endedBy: string | null
  readonly endReason: string | null
  readonly noticesSent: { readonly beforeEnd: boolean; readonly atEnd: boolean }
}

export type CreateDelegationError =
  | 'same_person'
  | 'end_required'
  | 'end_not_after_start'
  | 'too_long'
  | 'scope_empty'
  | 'blocked_action'
  | 'reason_required'
  | 'not_both_members'
  | 'personal_workspace_outward'
  | 'foreign_scope'

export interface CreateDelegationInput {
  readonly id: string
  readonly workspaceId: string
  readonly workspaceKind: 'shared' | 'personal'
  readonly delegatorId: string
  readonly delegateId: string
  readonly memberIds: readonly string[]
  readonly scope: readonly string[]
  readonly scopeWorkspaceIds: readonly string[]
  readonly startsAt: number
  readonly endsAt: number | null
  readonly reason: string
  readonly now: number
}

export function defaultEndsAt(startsAt: number): number {
  return startsAt + DELEGATION_DEFAULT_MS
}

/** Creates an offer. The delegate has not accepted yet, so the status is `offered`. */
export function createDelegation(
  input: CreateDelegationInput,
): { ok: true; delegation: Delegation } | { ok: false; error: CreateDelegationError } {
  if (input.delegatorId === input.delegateId) return { ok: false, error: 'same_person' }
  if (input.workspaceKind === 'personal') return { ok: false, error: 'personal_workspace_outward' }
  if (!input.memberIds.includes(input.delegatorId) || !input.memberIds.includes(input.delegateId)) {
    return { ok: false, error: 'not_both_members' }
  }
  if (input.scopeWorkspaceIds.some((ws) => ws !== input.workspaceId)) {
    return { ok: false, error: 'foreign_scope' }
  }
  if (input.scope.length === 0) return { ok: false, error: 'scope_empty' }
  if (firstBlockedInScope(input.scope) !== null) return { ok: false, error: 'blocked_action' }
  if (input.reason.trim() === '') return { ok: false, error: 'reason_required' }
  if (input.endsAt === null) return { ok: false, error: 'end_required' }
  if (input.endsAt <= input.startsAt) return { ok: false, error: 'end_not_after_start' }
  if (input.endsAt - input.startsAt > DELEGATION_MAX_MS) return { ok: false, error: 'too_long' }
  return {
    ok: true,
    delegation: {
      id: input.id,
      workspaceId: input.workspaceId,
      delegatorId: input.delegatorId,
      delegateId: input.delegateId,
      scope: [...input.scope],
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      reason: input.reason.trim(),
      status: 'offered',
      createdAt: input.now,
      acceptedAt: null,
      endedAt: null,
      endedBy: null,
      endReason: null,
      noticesSent: { beforeEnd: false, atEnd: false },
    },
  }
}

/** Only the delegate can accept, and only before the window closes (PRM-430). */
export function acceptDelegation(
  delegation: Delegation,
  actorId: string,
  now: number,
): { ok: true; delegation: Delegation } | { ok: false; error: 'not_delegate' | 'not_offered' | 'window_closed' } {
  if (actorId !== delegation.delegateId) return { ok: false, error: 'not_delegate' }
  if (delegation.status !== 'offered') return { ok: false, error: 'not_offered' }
  if (now >= delegation.endsAt) return { ok: false, error: 'window_closed' }
  return { ok: true, delegation: { ...delegation, status: 'active', acceptedAt: now } }
}

export type EndingRole = 'delegator' | 'delegate' | 'owner' | 'system'

/**
 * Ends a grant. The roles are the two people, an owner, or the system for a removal or a
 * suspension (PRM-432 rules 1 and 2). Nothing the delegate created is deleted.
 */
export function endDelegation(
  delegation: Delegation,
  by: { readonly id: string; readonly role: EndingRole },
  reason: string,
  now: number,
): { ok: true; delegation: Delegation; itemsKept: true; notifyDelegate: true } | { ok: false; error: 'already_ended' } {
  if (delegation.status === 'ended' || delegation.status === 'expired') {
    return { ok: false, error: 'already_ended' }
  }
  return {
    ok: true,
    delegation: {
      ...delegation,
      status: 'ended',
      endedAt: now,
      endedBy: by.id,
      endReason: reason.trim() === '' ? by.role : reason.trim(),
    },
    itemsKept: true,
    notifyDelegate: true,
  }
}

/** Whether a grant takes effect at the given time. The check runs at each request (PRM-432 rule 3). */
export function isEffective(delegation: Delegation, now: number): boolean {
  return delegation.status === 'active' && now >= delegation.startsAt && now < delegation.endsAt
}

export type DelegationDenialCode = 'delegation_out_of_scope' | 'delegation_ended' | 'delegation_lost_permission'

export interface DelegationDenial {
  readonly code: DelegationDenialCode
  /** The end date for `delegation_ended`, as epoch milliseconds. */
  readonly endedOn?: number
}

/**
 * The denial a delegate sees for one permission. Returns null when the grant is effective and
 * covers the permission. It never names another delegation (PRM-434 rule 2).
 *
 * An offer not yet accepted returns null. The caller shows the ordinary not-shared denial for it.
 */
export function delegationDenial(
  delegation: Delegation,
  permissionId: string,
  now: number,
  delegatorStillHolds: boolean,
): DelegationDenial | null {
  if (delegation.status === 'offered') return null
  const past = now >= delegation.endsAt
  if (delegation.status === 'ended' || delegation.status === 'expired' || past) {
    return { code: 'delegation_ended', endedOn: delegation.endedAt ?? delegation.endsAt }
  }
  if (!delegation.scope.includes(permissionId)) return { code: 'delegation_out_of_scope' }
  if (!delegatorStillHolds) return { code: 'delegation_lost_permission' }
  return null
}

export interface ExpiryStep {
  readonly status: DelegationStatus
  readonly notices: readonly ('before_end' | 'at_end')[]
  readonly noticesSent: { readonly beforeEnd: boolean; readonly atEnd: boolean }
}

/**
 * One expiry check for a grant (PRM-436). A notice is sent once to each person. An active grant
 * past its end becomes `expired`. Extending it is not possible here; see {@link extendDelegation}.
 */
export function expiryStep(delegation: Delegation, now: number): ExpiryStep {
  if (delegation.status !== 'active') {
    return { status: delegation.status, notices: [], noticesSent: delegation.noticesSent }
  }
  const notices: Array<'before_end' | 'at_end'> = []
  let beforeEnd = delegation.noticesSent.beforeEnd
  let atEnd = delegation.noticesSent.atEnd
  if (!beforeEnd && now >= delegation.endsAt - EXPIRY_NOTICE_LEAD_MS) {
    notices.push('before_end')
    beforeEnd = true
  }
  if (!atEnd && now >= delegation.endsAt) {
    notices.push('at_end')
    atEnd = true
  }
  const status: DelegationStatus = now >= delegation.endsAt ? 'expired' : 'active'
  return { status, notices, noticesSent: { beforeEnd, atEnd } }
}

/** An expired grant is kept for 30 days, then archived (PRM-436 rule 3). */
export function shouldArchive(delegation: Delegation, now: number): boolean {
  return delegation.status === 'expired' && now >= delegation.endsAt + EXPIRED_RETENTION_MS
}

/** Extending is a new grant that needs a new acceptance (PRM-436 rule 4). */
export function extendDelegation(): { ok: false; error: 'new_grant_required' } {
  return { ok: false, error: 'new_grant_required' }
}
