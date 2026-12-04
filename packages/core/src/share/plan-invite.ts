/**
 * Plan share invites (19.14, PLN-231): one recipient, one scope, an expiry, and nothing granted
 * until the named person accepts. Pure rules over rows that mirror the `plan_share_invites` table,
 * which is created in migration 669 and written by `packages/db/src/repos/plan-shares.ts`.
 */
import type { PlanShare, PlanShareMode } from './plan-share'

export const INVITE_TTL_MS = 7 * 24 * 60 * 60_000

export type InviteState = 'pending' | 'accepted' | 'revoked' | 'expired'

export interface PlanInvite {
  id: string
  shareId: string
  /** The handle exactly as the owner typed it. This is what the owner sees later (PLN-237 rule 4). */
  recipientHandle: string
  state: InviteState
  createdAt: number
  expiresAt: number
  acceptedAt: number | null
  acceptedBy: string | null
  /** Set by a re-scope after acceptance (PLN-231 rule 7). Null means the share's own mode. */
  modeOverride: PlanShareMode | null
}

/** Compare handles without case, a leading @ or stray spaces. The stored value stays as typed. */
export function normalizeHandle(handle: string): string {
  return handle.trim().replace(/^@+/, '').toLowerCase()
}

/** The state a reader should act on: a pending invite past its time is expired (PLN-231 rule 3). */
export function effectiveState(invite: PlanInvite, now: number): InviteState {
  if (invite.state === 'pending' && now >= invite.expiresAt) return 'expired'
  return invite.state
}

export type InviteRefusal =
  | 'not-owner'
  | 'share-not-invite'
  | 'share-withdrawn'
  | 'empty-handle'
  | 'name-not-confirmed'
  | 'duplicate-id'
  | 'not-found'
  | 'not-signed-in'
  | 'wrong-account'
  | 'not-pending'

export type InviteResult =
  { ok: true; invite: PlanInvite; invites: PlanInvite[] } | { ok: false; refusal: InviteRefusal }

export interface CreateInviteInput {
  id: string
  actorId: string
  handle: string
  /** True once the owner has seen the resolved name and confirmed it (PLN-231 rule 2). */
  confirmedResolvedName: boolean
  now: number
}

export function createInvite(
  share: PlanShare,
  invites: readonly PlanInvite[],
  input: CreateInviteInput,
): InviteResult {
  if (input.actorId !== share.ownerId) return { ok: false, refusal: 'not-owner' }
  if (share.visibility !== 'invite') return { ok: false, refusal: 'share-not-invite' }
  if (share.revokedAt !== null) return { ok: false, refusal: 'share-withdrawn' }
  if (normalizeHandle(input.handle) === '') return { ok: false, refusal: 'empty-handle' }
  if (!input.confirmedResolvedName) return { ok: false, refusal: 'name-not-confirmed' }
  if (invites.some((i) => i.id === input.id)) return { ok: false, refusal: 'duplicate-id' }
  const invite: PlanInvite = {
    id: input.id,
    shareId: share.id,
    recipientHandle: input.handle.trim(),
    state: 'pending',
    createdAt: input.now,
    expiresAt: input.now + INVITE_TTL_MS,
    acceptedAt: null,
    acceptedBy: null,
    modeOverride: null,
  }
  return { ok: true, invite, invites: [...invites, invite] }
}

/**
 * Accept an invite. A signed-out reader gets `not-signed-in` (the screen shows a sign-in prompt),
 * and a signed-in account that is not the named handle gets `wrong-account` (PLN-231 rule 5). An
 * invite on a withdrawn share cannot be accepted (PLN-236 rule 4).
 */
export function acceptInvite(
  share: PlanShare,
  invites: readonly PlanInvite[],
  inviteId: string,
  signedInHandle: string | null,
  now: number,
): InviteResult {
  const found = invites.find((i) => i.id === inviteId && i.shareId === share.id)
  if (!found || share.revokedAt !== null) return { ok: false, refusal: 'not-found' }
  if (signedInHandle === null) return { ok: false, refusal: 'not-signed-in' }
  if (effectiveState(found, now) !== 'pending') return { ok: false, refusal: 'not-pending' }
  if (normalizeHandle(signedInHandle) !== normalizeHandle(found.recipientHandle)) {
    return { ok: false, refusal: 'wrong-account' }
  }
  const invite: PlanInvite = {
    ...found,
    state: 'accepted',
    acceptedAt: now,
    acceptedBy: found.recipientHandle,
  }
  return { ok: true, invite, invites: invites.map((i) => (i.id === inviteId ? invite : i)) }
}

/** Revoke exactly one invite. The others are returned as they were (PLN-231 rule 4). */
export function revokeInvite(
  share: PlanShare,
  invites: readonly PlanInvite[],
  inviteId: string,
  actorId: string,
): InviteResult {
  if (actorId !== share.ownerId) return { ok: false, refusal: 'not-owner' }
  const found = invites.find((i) => i.id === inviteId && i.shareId === share.id)
  if (!found) return { ok: false, refusal: 'not-found' }
  const invite: PlanInvite = found.state === 'revoked' ? found : { ...found, state: 'revoked' }
  return { ok: true, invite, invites: invites.map((i) => (i.id === inviteId ? invite : i)) }
}

/** Re-scope an accepted invite, for example to the countdown only (PLN-231 rule 7). */
export function rescopeInvite(
  share: PlanShare,
  invites: readonly PlanInvite[],
  inviteId: string,
  actorId: string,
  mode: PlanShareMode,
): InviteResult {
  if (actorId !== share.ownerId) return { ok: false, refusal: 'not-owner' }
  const found = invites.find((i) => i.id === inviteId && i.shareId === share.id)
  if (!found) return { ok: false, refusal: 'not-found' }
  if (found.state !== 'accepted') return { ok: false, refusal: 'not-pending' }
  const invite: PlanInvite = { ...found, modeOverride: mode }
  return { ok: true, invite, invites: invites.map((i) => (i.id === inviteId ? invite : i)) }
}

/** Void every invite for the given shares in one pass (plan, group or account deletion). */
export function revokeInvitesForShares(
  invites: readonly PlanInvite[],
  shareIds: ReadonlySet<string>,
): PlanInvite[] {
  return invites.map((i) =>
    shareIds.has(i.shareId) && i.state !== 'revoked' ? { ...i, state: 'revoked' as const } : i,
  )
}

/**
 * Whether this signed-in handle holds a live accepted invite on the share right now. The mode the
 * viewer gets is the invite's override when there is one.
 */
export function inviteGrant(
  share: PlanShare,
  invites: readonly PlanInvite[],
  signedInHandle: string | null,
): { granted: false } | { granted: true; mode: PlanShareMode } {
  if (signedInHandle === null || share.revokedAt !== null) return { granted: false }
  const me = normalizeHandle(signedInHandle)
  const hit = invites.find(
    (i) =>
      i.shareId === share.id && i.state === 'accepted' && normalizeHandle(i.recipientHandle) === me,
  )
  return hit ? { granted: true, mode: hit.modeOverride ?? share.scope.mode } : { granted: false }
}
