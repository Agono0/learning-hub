/**
 * Deactivating and reactivating a member (spec 15.55, DAC-001 to DAC-003).
 *
 * Deactivation is the reversible middle state between member and ex-member: sign-in stops, every
 * session in the workspace ends, and nothing the member made is moved, hidden or deleted (rule 1).
 * It reuses the member state `suspended` that the seat rules already know, and it is told apart from
 * any other suspension by `deactivatedAt` being set, so a reactivation can never lift a hold that
 * this feature did not place.
 *
 * Owner-only (rule 3). An owner cannot deactivate themselves or another owner: a workspace must
 * stay governable, and the way out for an owner is the ownership transfer first.
 *
 * This module decides; the repo writes the row, the audit entry and the session revocations.
 */
import type { MemberRow } from './members'

export const DEACTIVATION_REASON_MAX = 500

/** A long-deactivated row is a removal decision nobody has made yet (DAC-003 rule 5). */
export const LONG_DEACTIVATION_DAYS = 90

/**
 * The seat rule, in one written sentence (DAC-003 rule 3). It is the same rule `countSeats` applies
 * to a suspended member, so the member list and the billing screen cannot disagree.
 */
export const DEACTIVATED_SEAT_RULE =
  'A deactivated member still counts as a seat; the seat is reserved until they are reactivated or removed.'

/** The four consequences the confirm names, in order (DAC-001 rule 4). Keys, for the EN and AR catalogs. */
export const DEACTIVATION_CONSEQUENCES = [
  'access_ends_now',
  'data_stays',
  'reactivation_restores',
  'removal_is_different',
] as const

export interface DeactivationMember extends MemberRow {
  removedAt: string | null
  deactivatedAt: string | null
}

export type DeactivationDecision =
  { ok: true; reason: string | null } | { ok: false; reason: string }

function ownerActing(actor: DeactivationMember): string | null {
  if (actor.removedAt) return 'a removed member cannot act'
  if (actor.state !== 'active') return 'a suspended or removed member cannot act'
  if (actor.role !== 'owner') return 'only an owner can deactivate or reactivate a member'
  return null
}

/** The optional stated reason: trimmed, empty becomes none, and capped. */
export function normalizeReason(
  raw: string | null | undefined,
): { ok: true; value: string | null } | { ok: false; reason: string } {
  const text = (raw ?? '').trim()
  if (text.length === 0) return { ok: true, value: null }
  if (text.length > DEACTIVATION_REASON_MAX) {
    return { ok: false, reason: `the reason can be at most ${DEACTIVATION_REASON_MAX} characters` }
  }
  return { ok: true, value: text }
}

export function decideDeactivation(input: {
  actor: DeactivationMember
  target: DeactivationMember
  reason?: string | null
}): DeactivationDecision {
  const blocked = ownerActing(input.actor)
  if (blocked) return { ok: false, reason: blocked }
  const { actor, target } = input
  if (target.removedAt) return { ok: false, reason: 'that member has been removed' }
  if (target.id === actor.id) return { ok: false, reason: 'you cannot deactivate yourself' }
  if (target.role === 'owner') {
    return { ok: false, reason: 'an owner cannot be deactivated; transfer ownership first' }
  }
  if (target.state === 'invited') {
    return {
      ok: false,
      reason: 'an invited person has not joined yet; revoke the invitation instead',
    }
  }
  if (target.state === 'suspended') {
    return {
      ok: false,
      reason: target.deactivatedAt
        ? 'that member is already deactivated'
        : 'that member is already suspended',
    }
  }
  const reason = normalizeReason(input.reason)
  if (!reason.ok) return { ok: false, reason: reason.reason }
  return { ok: true, reason: reason.value }
}

export function decideReactivation(input: {
  actor: DeactivationMember
  target: DeactivationMember
}): { ok: true } | { ok: false; reason: string } {
  const blocked = ownerActing(input.actor)
  if (blocked) return { ok: false, reason: blocked }
  const { target } = input
  if (target.removedAt) return { ok: false, reason: 'that member has been removed' }
  if (target.state !== 'suspended' || !target.deactivatedAt) {
    return { ok: false, reason: 'that member is not deactivated' }
  }
  return { ok: true }
}

/** The mark a byline carries for a deactivated member (DAC-001 rule 2): the name stays readable. */
export function bylineMark(
  member: Pick<DeactivationMember, 'state' | 'deactivatedAt'>,
): 'deactivated' | null {
  return member.state === 'suspended' && member.deactivatedAt ? 'deactivated' : null
}

/** Whole days a member has been deactivated, or null when they are not. */
export function daysDeactivated(
  member: Pick<DeactivationMember, 'state' | 'deactivatedAt'>,
  now: string,
): number | null {
  if (!member.deactivatedAt || member.state !== 'suspended') return null
  const ms = Date.parse(now) - Date.parse(member.deactivatedAt)
  return Number.isFinite(ms) && ms >= 0 ? Math.floor(ms / 86_400_000) : 0
}

/** The gentle marker for a long-deactivated row (DAC-003 rule 5). */
export function longDeactivationMarker(
  member: Pick<DeactivationMember, 'state' | 'deactivatedAt'>,
  now: string,
): { since: string; days: number } | null {
  const days = daysDeactivated(member, now)
  if (days === null || days < LONG_DEACTIVATION_DAYS || !member.deactivatedAt) return null
  return { since: member.deactivatedAt, days }
}

/** The one plain note sent to the member, once per change (DAC-002 rules 1 and 2). No reason, no actor. */
export function deactivationNotice(input: {
  workspaceName: string
  change: 'deactivated' | 'reactivated'
}): {
  subjectKey: string
  params: { workspace: string }
  mentions: { reason: false; actor: false; dataRights: boolean }
} {
  return {
    subjectKey:
      input.change === 'deactivated' ? 'member.deactivated.notice' : 'member.reactivated.notice',
    params: { workspace: input.workspaceName },
    mentions: { reason: false, actor: false, dataRights: input.change === 'deactivated' },
  }
}
