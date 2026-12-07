/**
 * Plan shares (19.14, PLN-230, 233, 234, 236, 237): pure rules, no storage.
 *
 * A share row is never deleted by a withdrawal. It gets `revokedAt`, and its token hash stays
 * reserved, so a dead link cannot come back (PLN-234). Every function takes the rows it needs and
 * returns new rows; nothing here reads a clock, a database or a random source it was not handed.
 * The rows mirror the `plan_shares` table: storage and the routes that read it are
 * `packages/db/src/repos/plan-shares.ts` and `apps/web/src/server/handlers/share/plan/`.
 */
import { sha256Hex, toBase64Url } from '../crypto-sync'

export type PlanShareVisibility = 'link' | 'invite'
export type PlanShareMode = 'countdown' | 'plan'

export interface PlanShareScope {
  mode: PlanShareMode
  /** Off by default (PLN-232 rule 3). */
  includeExamDate: boolean
  /** Per-day target numbers. Off by default (PLN-232 rule 3). */
  includeTargets: boolean
  /** Off by default (PLN-232 rule 4). */
  allowCopy: boolean
}

export interface ScopeChange {
  at: number
  from: PlanShareMode
  to: PlanShareMode
}

export interface PlanShare {
  id: string
  planId: string
  ownerId: string
  /** Hash of the token. The token itself is never stored. */
  tokenHash: string
  visibility: PlanShareVisibility
  groupId: string | null
  scope: PlanShareScope
  createdAt: number
  revokedAt: number | null
  revokedReason: ShareRevokeReason | null
  scopeChanges: ScopeChange[]
}

export type ShareRevokeReason = 'owner' | 'owner_deleted' | 'plan_deleted' | 'group_deleted'

export const DEFAULT_SCOPE: PlanShareScope = {
  mode: 'plan',
  includeExamDate: false,
  includeTargets: false,
  allowCopy: false,
}

/** Fields that never leave the owner's account in any mode (PLN-230 rule 1, PLN-232 rule 2). */
export const ALWAYS_EXCLUDED = [
  'noteText',
  'cardContents',
  'answerHistory',
  'lapseCounts',
  'deviceIds',
  'otherPlans',
  'learnerNames',
  'viewerCounts',
] as const

/** Names no stored share row or owner fact may carry (PLN-237 rule 2). */
export const FORBIDDEN_VIEWER_KEYS = [
  'viewCount',
  'views',
  'lastViewedAt',
  'ip',
  'ipAddress',
  'userAgent',
  'deviceType',
  'location',
  'viewerId',
  'viewers',
] as const

export type ScopeField =
  | 'title'
  | 'courseName'
  | 'examDate'
  | 'daysRemaining'
  | 'blockTitles'
  | 'dayTargets'
  | 'completionTotals'
  | 'coverage'
  | 'publishedAt'

/** What the share screen lists before any link exists (PLN-230 rule 1). */
export function describeScope(scope: PlanShareScope): {
  included: ScopeField[]
  excluded: string[]
} {
  const included: ScopeField[] = ['publishedAt']
  if (scope.mode === 'countdown') {
    included.push('coverage')
    if (scope.includeExamDate) included.push('examDate', 'daysRemaining')
  } else {
    included.push('title', 'courseName', 'blockTitles', 'completionTotals')
    if (scope.includeExamDate) included.push('examDate', 'daysRemaining')
    if (scope.includeTargets) included.push('dayTargets')
  }
  const left: string[] = [...ALWAYS_EXCLUDED]
  if (!scope.includeExamDate) left.push('examDate')
  if (scope.mode === 'plan' && !scope.includeTargets) left.push('dayTargets')
  if (scope.mode === 'countdown')
    left.push('title', 'blockTitles', 'dayTargets', 'completionTotals')
  return { included, excluded: left }
}

/** 24 random bytes as base64url. The caller supplies the bytes, so a test can fix them. */
export function newShareToken(randomBytes: Uint8Array): string {
  if (randomBytes.length < 24) throw new Error('plan-share: token needs at least 24 random bytes')
  return toBase64Url(randomBytes.slice(0, 24))
}

export function hashShareToken(token: string): string {
  return sha256Hex(`lh-plan-share/v1:${token}`)
}

export type CreateShareRefusal =
  'not-owner' | 'not-group-member' | 'token-reserved' | 'duplicate-id' | 'bad-token'

export type CreateShareResult =
  { ok: true; share: PlanShare; shares: PlanShare[] } | { ok: false; refusal: CreateShareRefusal }

export interface CreateShareInput {
  id: string
  planId: string
  /** The plan's owner as the plan store says it. */
  planOwnerId: string
  /** Who is asking. */
  actorId: string
  visibility: PlanShareVisibility
  groupId?: string | null
  /** Result of the live membership check for `groupId`. */
  actorIsGroupMember?: boolean
  scope?: Partial<PlanShareScope>
  token: string
  now: number
}

/**
 * Create a share. The default is private: nothing exists until this is called (PLN-230 rule 8).
 * A group share needs current membership (PLN-233 rule 1). A token hash that any row, active or
 * withdrawn, already holds is refused (PLN-234 rule 1).
 */
export function createShare(
  shares: readonly PlanShare[],
  input: CreateShareInput,
): CreateShareResult {
  if (input.actorId !== input.planOwnerId) return { ok: false, refusal: 'not-owner' }
  if (input.token.length < 32) return { ok: false, refusal: 'bad-token' }
  const groupId = input.groupId ?? null
  if (groupId !== null && input.actorIsGroupMember !== true) {
    return { ok: false, refusal: 'not-group-member' }
  }
  if (shares.some((s) => s.id === input.id)) return { ok: false, refusal: 'duplicate-id' }
  const tokenHash = hashShareToken(input.token)
  if (shares.some((s) => s.tokenHash === tokenHash)) return { ok: false, refusal: 'token-reserved' }
  const share: PlanShare = {
    id: input.id,
    planId: input.planId,
    ownerId: input.planOwnerId,
    tokenHash,
    visibility: input.visibility,
    groupId,
    scope: { ...DEFAULT_SCOPE, ...input.scope },
    createdAt: input.now,
    revokedAt: null,
    revokedReason: null,
    scopeChanges: [],
  }
  return { ok: true, share, shares: [...shares, share] }
}

function revokeWhere(
  shares: readonly PlanShare[],
  match: (s: PlanShare) => boolean,
  now: number,
  reason: ShareRevokeReason,
): { shares: PlanShare[]; revoked: PlanShare[] } {
  const revoked: PlanShare[] = []
  const next = shares.map((s) => {
    if (s.revokedAt !== null || !match(s)) return s
    const dead: PlanShare = { ...s, revokedAt: now, revokedReason: reason }
    revoked.push(dead)
    return dead
  })
  return { shares: next, revoked }
}

export type WithdrawResult =
  | { ok: true; shares: PlanShare[]; share: PlanShare; changed: boolean }
  | { ok: false; refusal: 'not-found' | 'not-owner' }

/**
 * Withdraw one share. Withdrawing again changes nothing and keeps the first time. The plan row is
 * not an input, so a withdrawal cannot touch it (PLN-234 rule 6).
 */
export function withdrawShare(
  shares: readonly PlanShare[],
  shareId: string,
  actorId: string,
  now: number,
): WithdrawResult {
  const found = shares.find((s) => s.id === shareId)
  if (!found) return { ok: false, refusal: 'not-found' }
  if (found.ownerId !== actorId) return { ok: false, refusal: 'not-owner' }
  if (found.revokedAt !== null)
    return { ok: true, shares: [...shares], share: found, changed: false }
  const out = revokeWhere(shares, (s) => s.id === shareId, now, 'owner')
  return { ok: true, shares: out.shares, share: out.revoked[0]!, changed: true }
}

/** Plan deleted: every share for it is withdrawn in the same step (PLN-231 rule 8). */
export function withdrawForPlan(shares: readonly PlanShare[], planId: string, now: number) {
  return revokeWhere(shares, (s) => s.planId === planId, now, 'plan_deleted')
}

/**
 * Group deleted: its plan shares are withdrawn (PLN-233 rule 8).
 *
 * NO CALL SITE YET, and deliberately so: the tree has no group-deletion path. A group closes
 * (`guilds.closed_at`) and is never deleted, and closing is not deletion, so nothing may call this
 * until that is decided (#3791). Leaving the group is not the trigger either: PLN-233 rule 3 keeps
 * the share live and has the owner offered a withdrawal instead, which `leaveGuildChecked` returns.
 */
export function withdrawForGroup(shares: readonly PlanShare[], groupId: string, now: number) {
  return revokeWhere(shares, (s) => s.groupId === groupId, now, 'group_deleted')
}

/** Owner account deleted: every share they own is withdrawn first (PLN-234 rule 8, PLN-236). */
export function withdrawForOwner(shares: readonly PlanShare[], ownerId: string, now: number) {
  return revokeWhere(shares, (s) => s.ownerId === ownerId, now, 'owner_deleted')
}

/** Tombstones go with the plan, and only then (PLN-234 rule 7). */
export function dropTombstonesForPlan(shares: readonly PlanShare[], planId: string): PlanShare[] {
  return shares.filter((s) => s.planId !== planId)
}

/**
 * Change a share between countdown and full plan. Each real switch is recorded with its time
 * (PLN-235 rule 8). A withdrawn share cannot be rescoped, so it cannot be brought back that way.
 */
export function rescopeShare(
  shares: readonly PlanShare[],
  shareId: string,
  actorId: string,
  change: Partial<PlanShareScope>,
  now: number,
): WithdrawResult {
  const found = shares.find((s) => s.id === shareId)
  if (!found) return { ok: false, refusal: 'not-found' }
  if (found.ownerId !== actorId) return { ok: false, refusal: 'not-owner' }
  if (found.revokedAt !== null) return { ok: false, refusal: 'not-found' }
  const scope = { ...found.scope, ...change }
  const modeChanged = scope.mode !== found.scope.mode
  const updated: PlanShare = {
    ...found,
    scope,
    scopeChanges: modeChanged
      ? [...found.scopeChanges, { at: now, from: found.scope.mode, to: scope.mode }]
      : found.scopeChanges,
  }
  return {
    ok: true,
    shares: shares.map((s) => (s.id === shareId ? updated : s)),
    share: updated,
    changed: modeChanged || JSON.stringify(scope) !== JSON.stringify(found.scope),
  }
}

/** The numbers the account deletion screen states before it runs (PLN-236 rule 7). */
export function deletionSummary(
  shares: readonly PlanShare[],
  invites: readonly { shareId: string; state: string }[],
  ownerId: string,
): { activeShares: number; pendingOrAcceptedInvites: number } {
  const mine = new Set(
    shares.filter((s) => s.ownerId === ownerId && s.revokedAt === null).map((s) => s.id),
  )
  return {
    activeShares: mine.size,
    pendingOrAcceptedInvites: invites.filter(
      (i) => mine.has(i.shareId) && (i.state === 'pending' || i.state === 'accepted'),
    ).length,
  }
}

export interface ShareCopyCount {
  shareId: string
  count: number
}

/** Copies are a total with no identity (PLN-237 rule 5). */
export function recordCopy(counts: readonly ShareCopyCount[], shareId: string): ShareCopyCount[] {
  const has = counts.some((c) => c.shareId === shareId)
  return has
    ? counts.map((c) => (c.shareId === shareId ? { ...c, count: c.count + 1 } : c))
    : [...counts, { shareId, count: 1 }]
}

export interface OwnerShareFacts {
  shareId: string
  createdAt: number
  mode: PlanShareMode
  visibility: PlanShareVisibility
  groupId: string | null
  active: boolean
  /** Handles as the owner typed them, with the time each accepted. */
  accepted: { handle: string; at: number }[]
  copies: number
  /** True when nothing has happened yet, so the screen shows an empty state, not zeroes. */
  empty: boolean
  /** The one-line statement of what is not recorded, as a message key (PLN-237 rule 7). */
  notRecordedKey: 'plan.share.notRecorded'
}

/**
 * What the owner may learn about one share (PLN-237). There is no view count, no last-viewed time
 * and no per-person table, and the shape has no place to put one. No export function exists.
 */
export function ownerFacts(
  share: PlanShare,
  invites: readonly {
    shareId: string
    state: string
    recipientHandle: string
    acceptedAt: number | null
  }[],
  counts: readonly ShareCopyCount[],
): OwnerShareFacts {
  const accepted = invites
    .filter((i) => i.shareId === share.id && i.state === 'accepted' && i.acceptedAt !== null)
    .map((i) => ({ handle: i.recipientHandle, at: i.acceptedAt as number }))
    .sort((a, b) => a.at - b.at)
  const copies = counts.find((c) => c.shareId === share.id)?.count ?? 0
  return {
    shareId: share.id,
    createdAt: share.createdAt,
    mode: share.scope.mode,
    visibility: share.visibility,
    groupId: share.groupId,
    active: share.revokedAt === null,
    accepted,
    copies,
    empty: accepted.length === 0 && copies === 0,
    notRecordedKey: 'plan.share.notRecorded',
  }
}

/** Active shares first, newest first inside each group, for the per-plan list (PLN-234 rule 5). */
export function listSharesForPlan(shares: readonly PlanShare[], planId: string): PlanShare[] {
  return shares
    .filter((s) => s.planId === planId)
    .sort(
      (a, b) =>
        Number(a.revokedAt !== null) - Number(b.revokedAt !== null) || b.createdAt - a.createdAt,
    )
}
