/**
 * Emergency access for a nominee (ENC-150 to ENC-159). Pure policy: every rule here takes
 * the facts and an explicit clock and returns a verdict. The server owns the timer and the
 * mailbox, the nominee's device owns the unwrap; this file owns the rules, and it never
 * sees, stores or returns key material. Numbers marked `proposal` in the spec are proposals.
 */

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000

/** ENC-152 rule 1: default 7 days (proposal), allowed 3 to 30. */
export const EMERGENCY_WAIT_DEFAULT_DAYS = 7
export const EMERGENCY_WAIT_MIN_DAYS = 3
export const EMERGENCY_WAIT_MAX_DAYS = 30
/** ENC-151 rule 3: an unaccepted invitation expires in 14 days (proposal). */
export const EMERGENCY_INVITE_DAYS = 14
/** ENC-156 rule 1: a grant lasts 30 days from the unlock (proposal). */
export const EMERGENCY_GRANT_DAYS = 30
/** ENC-152 rule 3: the owner hears again this long before the period ends. */
export const EMERGENCY_REMINDER_BEFORE_MS = 24 * HOUR_MS
/** ENC-157 rule 1: a sign-in no older than this counts as fresh. */
export const EMERGENCY_FRESH_SIGN_IN_MS = 10 * 60_000
/** ENC-157 rule 4: three failures in an hour lock the action for 24 hours. */
export const EMERGENCY_FAIL_LIMIT = 3
export const EMERGENCY_FAIL_WINDOW_MS = HOUR_MS
export const EMERGENCY_LOCKOUT_MS = 24 * HOUR_MS
/** ENC-153 rule 6: three cancellations within 90 days raise a note to the owner. */
export const EMERGENCY_REPEAT_CANCELS = 3
export const EMERGENCY_REPEAT_WINDOW_MS = 90 * DAY_MS

/** Clamp a stored waiting period into 3 to 30 whole days; a bad value falls back to 7. */
export function normalizeWaitingDays(raw: number | null | undefined): number {
  if (raw === null || raw === undefined || !Number.isFinite(raw)) return EMERGENCY_WAIT_DEFAULT_DAYS
  return Math.min(EMERGENCY_WAIT_MAX_DAYS, Math.max(EMERGENCY_WAIT_MIN_DAYS, Math.round(raw)))
}

/** The typed reasons a step is refused. The caller maps each to its own message. */
export type EmergencyDenial =
  | 'owner_locked'
  | 'nominee_has_no_key'
  | 'nominee_already_set'
  | 'self_nominee'
  | 'invite_expired'
  | 'invite_not_accepted'
  | 'not_owner'
  | 'not_nominee'
  | 'already_granted'
  | 'not_pending'
  | 'not_fresh'
  | 'second_factor_required'
  | 'locked_out'
  | 'still_waiting'
  | 'grant_ended'
  | 'read_only'
  | 'chained_nominee'
  | 'key_material'

export type Verdict<T> = { ok: true; value: T } | { ok: false; denial: EmergencyDenial }

const ok = <T>(value: T): Verdict<T> => ({ ok: true, value })
const no = <T = never>(denial: EmergencyDenial): Verdict<T> => ({ ok: false, denial })

// ---------------------------------------------------------------------------------------
// Setup (ENC-150, ENC-151)
// ---------------------------------------------------------------------------------------

export interface NomineeSetupFacts {
  ownerId: string
  nomineeId: string
  /** The owner has the vault unlocked, so the wrap can be computed (ENC-151 rule 1). */
  ownerUnlocked: boolean
  /** The nominee is an account holder with a published public key (ENC-150 rule 3). */
  nomineeHasPublishedKey: boolean
  /** Release 1 allows one nominee (ENC-150 rule 5). Replacing one is a change, not an add. */
  hasActiveNominee: boolean
  replacing?: boolean
}

/** May the owner start inviting this nominee? */
export function canInviteNominee(f: NomineeSetupFacts): Verdict<true> {
  if (f.ownerId === f.nomineeId) return no('self_nominee')
  if (!f.ownerUnlocked) return no('owner_locked')
  if (!f.nomineeHasPublishedKey) return no('nominee_has_no_key')
  if (f.hasActiveNominee && !f.replacing) return no('nominee_already_set')
  return ok(true)
}

export interface EmergencyInvite {
  ownerId: string
  nomineeId: string
  createdAt: number
  expiresAt: number
  acceptedAt: number | null
}

export function createInvite(ownerId: string, nomineeId: string, now: number): EmergencyInvite {
  return {
    ownerId,
    nomineeId,
    createdAt: now,
    expiresAt: now + EMERGENCY_INVITE_DAYS * DAY_MS,
    acceptedAt: null,
  }
}

export type EmergencyInviteState = 'pending' | 'accepted' | 'expired'

export function emergencyInviteState(invite: EmergencyInvite, now: number): EmergencyInviteState {
  if (invite.acceptedAt !== null) return 'accepted'
  return now >= invite.expiresAt ? 'expired' : 'pending'
}

/**
 * The nominee accepts. Only then may the owner's device compute the wrap (ENC-151 rule 3:
 * nothing is stored for an unaccepted invitation). Only the named nominee can accept.
 */
export function acceptInvite(
  invite: EmergencyInvite,
  actorId: string,
  now: number,
): Verdict<EmergencyInvite> {
  if (actorId !== invite.nomineeId) return no('not_nominee')
  if (emergencyInviteState(invite, now) === 'expired') return no('invite_expired')
  return ok({ ...invite, acceptedAt: invite.acceptedAt ?? now })
}

/** A wrapped key may be stored only once the invitation is accepted (ENC-151 rule 3). */
export function mayStoreWrap(invite: EmergencyInvite, now: number): Verdict<true> {
  const s = emergencyInviteState(invite, now)
  if (s === 'expired') return no('invite_expired')
  if (s !== 'accepted') return no('invite_not_accepted')
  return ok(true)
}

// ---------------------------------------------------------------------------------------
// Requests and the waiting period (ENC-152, ENC-153, ENC-157)
// ---------------------------------------------------------------------------------------

export type EmergencyRequestState = 'waiting' | 'unlocked' | 'cancelled' | 'approved'

export interface EmergencyRequest {
  id: string
  accessId: string
  ownerId: string
  nomineeId: string
  requestedAt: number
  /** Absolute server time, so a client clock cannot shorten it (ENC-152 rule 6). */
  unlocksAt: number
  cancelledAt: number | null
  approvedAt: number | null
}

export interface VerificationFacts {
  /** Last full sign-in or re-authentication by the nominee, or null if none. */
  lastAuthAt: number | null
  secondFactorEnrolled: boolean
  secondFactorPassed: boolean
  /** Timestamps of this nominee's failed verifications, any order. */
  recentFailures: readonly number[]
}

/** Failures inside the window; older ones do not count (ENC-157 rule 4). */
function failuresInWindow(failures: readonly number[], now: number): number[] {
  return failures.filter((t) => t <= now && now - t < EMERGENCY_FAIL_WINDOW_MS)
}

/** When the lockout ends, or null if the nominee is not locked out. */
export function lockoutEndsAt(failures: readonly number[], now: number): number | null {
  const sorted = [...failures].filter((t) => t <= now).sort((a, b) => a - b)
  // The lock starts at the failure that reached the limit inside one window.
  for (let i = EMERGENCY_FAIL_LIMIT - 1; i < sorted.length; i++) {
    const first = sorted[i - (EMERGENCY_FAIL_LIMIT - 1)]!
    const last = sorted[i]!
    if (last - first < EMERGENCY_FAIL_WINDOW_MS && now < last + EMERGENCY_LOCKOUT_MS) {
      return last + EMERGENCY_LOCKOUT_MS
    }
  }
  return null
}

export interface StartRequestResult {
  request: EmergencyRequest
  /** The owner is told at the start and again before the end (ENC-152 rule 3). */
  notifyOwner: { startAt: number; reminderAt: number }
}

/**
 * The nominee asks for access. A failed verification starts nothing and notifies nobody
 * (ENC-157 rule 3), so a probing session makes no noise. Nothing here takes a role: no
 * support or admin parameter exists (ENC-152 rule 5, ENC-157 rule 6).
 */
export function startRequest(input: {
  id: string
  accessId: string
  ownerId: string
  nomineeId: string
  /** The signed-in account making the call. */
  actorId: string
  waitingDays: number | null | undefined
  verification: VerificationFacts
  /** A waiting request or an open grant already exists for this access. */
  hasLiveRequestOrGrant: boolean
  now: number
}): Verdict<StartRequestResult> {
  const { now, verification: v } = input
  if (input.actorId !== input.nomineeId) return no('not_nominee')
  if (lockoutEndsAt(v.recentFailures, now) !== null) return no('locked_out')
  if (input.hasLiveRequestOrGrant) return no('already_granted')
  if (v.lastAuthAt === null || now - v.lastAuthAt > EMERGENCY_FRESH_SIGN_IN_MS) {
    return no('not_fresh')
  }
  if (v.secondFactorEnrolled && !v.secondFactorPassed) return no('second_factor_required')
  const unlocksAt = now + normalizeWaitingDays(input.waitingDays) * DAY_MS
  return ok({
    request: {
      id: input.id,
      accessId: input.accessId,
      ownerId: input.ownerId,
      nomineeId: input.nomineeId,
      requestedAt: now,
      unlocksAt,
      cancelledAt: null,
      approvedAt: null,
    },
    notifyOwner: {
      startAt: now,
      reminderAt: Math.max(now, unlocksAt - EMERGENCY_REMINDER_BEFORE_MS),
    },
  })
}

/** Records a failed verification. Failures older than the window are dropped. */
export function recordVerificationFailure(failures: readonly number[], now: number): number[] {
  return [...failuresInWindow(failures, now), now]
}

export function requestState(r: EmergencyRequest, now: number): EmergencyRequestState {
  if (r.cancelledAt !== null) return 'cancelled'
  if (r.approvedAt !== null) return 'approved'
  return now >= r.unlocksAt ? 'unlocked' : 'waiting'
}

/** Milliseconds left, from the server clock, never below zero. */
export function remainingMs(r: EmergencyRequest, serverNow: number): number {
  return requestState(r, serverNow) === 'waiting' ? Math.max(0, r.unlocksAt - serverNow) : 0
}

/** Whole days while there are two or more, otherwise whole hours, otherwise minutes. */
export function emergencyRemainingLabel(ms: number): {
  unit: 'day' | 'hour' | 'minute'
  count: number
} {
  if (ms >= 2 * DAY_MS) return { unit: 'day', count: Math.floor(ms / DAY_MS) }
  if (ms >= HOUR_MS) return { unit: 'hour', count: Math.floor(ms / HOUR_MS) }
  return { unit: 'minute', count: Math.max(0, Math.ceil(ms / 60_000)) }
}

/**
 * Only the owner cancels, and a signed-in session is enough: no unlock (ENC-153 rule 1).
 * A request that has already unlocked cannot be cancelled (rule 5), and a cancelled one
 * cannot be resumed (rule 4): a new request starts a new period.
 */
export function cancelRequest(
  r: EmergencyRequest,
  actorId: string,
  now: number,
): Verdict<EmergencyRequest> {
  if (actorId !== r.ownerId) return no('not_owner')
  const s = requestState(r, now)
  if (s === 'unlocked' || s === 'approved') return no('already_granted')
  if (s === 'cancelled') return no('not_pending')
  return ok({ ...r, cancelledAt: now })
}

/** The owner approves early, which ends the wait (ENC-152 rule 4). */
export function approveEarly(
  r: EmergencyRequest,
  actorId: string,
  now: number,
): Verdict<EmergencyRequest> {
  if (actorId !== r.ownerId) return no('not_owner')
  if (requestState(r, now) !== 'waiting') return no('not_pending')
  return ok({ ...r, approvedAt: now })
}

/** Three cancellations inside 90 days show the owner a note (ENC-153 rule 6). */
export function repeatRequestNote(cancelledAt: readonly number[], now: number): boolean {
  const inside = cancelledAt.filter((t) => t <= now && now - t <= EMERGENCY_REPEAT_WINDOW_MS)
  return inside.length >= EMERGENCY_REPEAT_CANCELS
}

// ---------------------------------------------------------------------------------------
// The grant (ENC-154, ENC-156)
// ---------------------------------------------------------------------------------------

export interface EmergencyGrant {
  id: string
  requestId: string
  ownerId: string
  nomineeId: string
  grantedAt: number
  expiresAt: number
  revokedAt: number | null
}

/** The wrapped key may be handed out only once the request has unlocked or been approved. */
export function openGrant(
  r: EmergencyRequest,
  id: string,
  actorId: string,
  now: number,
): Verdict<EmergencyGrant> {
  if (actorId !== r.nomineeId) return no('not_nominee')
  const s = requestState(r, now)
  if (s === 'cancelled') return no('not_pending')
  if (s === 'waiting') return no('still_waiting')
  return ok({
    id,
    requestId: r.id,
    ownerId: r.ownerId,
    nomineeId: r.nomineeId,
    grantedAt: now,
    expiresAt: now + EMERGENCY_GRANT_DAYS * DAY_MS,
    revokedAt: null,
  })
}

export type GrantState = 'active' | 'expired' | 'ended'

export function grantState(g: EmergencyGrant, now: number): GrantState {
  if (g.revokedAt !== null && g.revokedAt <= now) return 'ended'
  return now >= g.expiresAt ? 'expired' : 'active'
}

/**
 * The owner ends a grant now. This does not rotate the data key: rotation is a separate,
 * deliberate action (ENC-063), so the verdict names it for the screen (ENC-156 rule 3).
 */
export function endGrant(
  g: EmergencyGrant,
  actorId: string,
  now: number,
): Verdict<{ grant: EmergencyGrant; rotatesKey: false; rotationEntry: 'ENC-063' }> {
  if (actorId !== g.ownerId) return no('not_owner')
  if (grantState(g, now) !== 'active') return no('grant_ended')
  return ok({ grant: { ...g, revokedAt: now }, rotatesKey: false, rotationEntry: 'ENC-063' })
}

// ---------------------------------------------------------------------------------------
// The nominee's session (ENC-154 rules 3, 4, 6; ENC-155)
// ---------------------------------------------------------------------------------------

export type EmergencySessionKind = 'owner' | 'nominee'

/** Paths a nominee session may reach: the vault and nothing else (ENC-155 rule 1). */
const NOMINEE_ALLOWED_PREFIXES = ['/api/vault', '/vault', '/api/session/end'] as const

/** Routes inside the vault namespace that a nominee must never reach, even read-only. */
const NOMINEE_BLOCKED_VAULT = [
  '/api/vault/emergency',
  '/api/vault/unlock-method',
  '/api/vault/recovery',
  '/api/vault/rotate',
] as const

function underPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`)
}

export type RouteAccess = 'allow' | 'not_found'

/**
 * A nominee session sees the vault and answers not-found for everything else, so the session
 * does not advertise the rest of the account (ENC-155 rule 5). Owners are not restricted here.
 */
export function routeAccess(kind: EmergencySessionKind, path: string): RouteAccess {
  if (kind === 'owner') return 'allow'
  const clean = path.split('#')[0]!.replace(/\/{2,}/g, '/')
  if (clean.split('/').includes('..')) return 'not_found'
  if (NOMINEE_BLOCKED_VAULT.some((p) => underPrefix(clean, p))) return 'not_found'
  return NOMINEE_ALLOWED_PREFIXES.some((p) => underPrefix(clean, p)) ? 'allow' : 'not_found'
}

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/** The nominee's access is read-only, enforced even where the API would allow the owner. */
export function methodAllowed(kind: EmergencySessionKind, method: string): Verdict<true> {
  if (kind === 'owner') return ok(true)
  return READ_METHODS.has(method.toUpperCase()) ? ok(true) : no('read_only')
}

/** A nominee cannot add a further nominee: that would extend the chain (ENC-154 rule 6). */
export function mayNameNominee(kind: EmergencySessionKind): Verdict<true> {
  return kind === 'nominee' ? no('chained_nominee') : ok(true)
}

// ---------------------------------------------------------------------------------------
// What the server keeps (ENC-158) and the record (ENC-159)
// ---------------------------------------------------------------------------------------

/** ENC-158 rule 1: the four things the server stores. */
export const EMERGENCY_STORED = [
  'wrapped_key',
  'nominee_public_key_ref',
  'waiting_days',
  'request_state_and_times',
] as const

/** ENC-158 rule 2: the four things it never stores. */
export const EMERGENCY_NEVER_STORED = [
  'data_key',
  'passphrase',
  'recovery_key',
  'unwrapped_material',
] as const

/** Field names that signal key material. A row holding any of them is refused. */
const KEY_MATERIAL =
  /(^|_)(data_?key|passphrase|recovery_?key|unwrapped|plaintext|secret|private_?key)($|_)/i

/** True when a record has a field that looks like key material (ENC-158, ENC-159 rule 3). */
export function holdsKeyMaterial(row: Record<string, unknown>): boolean {
  return Object.keys(row).some((k) => KEY_MATERIAL.test(k))
}

/** ENC-159 rule 1: the ten recorded steps. */
export const EMERGENCY_STEPS = [
  'nominee_added',
  'nominee_accepted',
  'nominee_changed',
  'nominee_removed',
  'request_started',
  'request_cancelled',
  'approved_early',
  'granted',
  'opened',
  'grant_ended',
] as const
export type EmergencyStep = (typeof EMERGENCY_STEPS)[number]

export interface EmergencyEvent {
  id: string
  accessId: string
  requestId: string | null
  step: EmergencyStep
  actor: string
  at: number
}

/** Builds a record row. It refuses an extra field that looks like key material. */
export function recordEmergencyEvent(
  e: EmergencyEvent & Record<string, unknown>,
): Verdict<EmergencyEvent> {
  if (holdsKeyMaterial(e)) return no('key_material')
  return ok({
    id: e.id,
    accessId: e.accessId,
    requestId: e.requestId,
    step: e.step,
    actor: e.actor,
    at: e.at,
  })
}

/** Who is told at each step (ENC-159 rule 2): the nominee at every change, the owner at two. */
export function noticeRecipients(step: EmergencyStep): { owner: boolean; nominee: boolean } {
  // The owner is told at the start and before the deadline (the reminder), and when the vault
  // is opened (ENC-154 rule 5); the nominee at every state change.
  return { owner: step === 'request_started' || step === 'opened', nominee: true }
}

/** The people who may read the record: the owner and the nominee, nobody else (rule 4). */
export function mayReadRecord(actorId: string, ownerId: string, nomineeId: string): boolean {
  return actorId === ownerId || actorId === nomineeId
}

/** A notice is sent once per step: a retry reuses the key rather than duplicating (rule 6). */
export function noticeKey(accessId: string, requestId: string | null, step: EmergencyStep): string {
  return `${accessId}:${requestId ?? '-'}:${step}`
}
