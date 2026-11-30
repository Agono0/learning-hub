/**
 * Session lifetime and the session list (PRM-350, PRM-353, PRM-354, PRM-356).
 *
 * A session has two clocks: an absolute lifetime that counts from first sign-in and never moves,
 * and an idle window that every authenticated request resets. Both can be shortened by a
 * workspace setting and never lengthened (PRM-350 rule 4). This module is pure: it decides
 * whether a request may proceed, when to warn, which rows the list shows and in what order, and
 * what a revocation touches. The rows themselves live in `user_sessions`.
 *
 * As built: there is no sign-in yet, so nothing here issues tokens. The decisions are the ones a
 * middleware will call once a session id arrives with a request.
 */

export type SessionKind = 'browser' | 'mobile'

export interface AuthSession {
  id: string
  actorId: string
  kind: SessionKind
  /** What the person sees: "Chrome on Windows", "Instinct for iPhone". */
  deviceLabel: string
  /** Coarse region only, never a full address (PRM-352 rule 1). */
  region: string | null
  createdAt: string
  lastSeenAt: string
  absoluteExpiresAt: string
  revokedAt: string | null
  /** 'ended' | 'all_others' | 'membership_removed' | 'suspicious' (PRM-354, PRM-355). */
  revokedReason: string | null
  /** The workspace name shown when a removal ended the session (PRM-355 rule 2). */
  revokedNote?: string | null
  /** The workspace the session was started in, when one was known (PRM-355 rule 3). */
  workspaceId?: string | null
  persistent: boolean
}

/** PRM-350 rule 1: proposal value, counts from first sign-in. */
export const SESSION_ABSOLUTE_DAYS = 30
/** PRM-350 rule 2: proposal values per kind. */
export const SESSION_IDLE_DAYS: Readonly<Record<SessionKind, number>> = { browser: 14, mobile: 90 }
/** PRM-356 rule 1: staying signed in raises the idle window, capped by the absolute limit. */
export const SESSION_PERSISTENT_IDLE_DAYS: Readonly<Record<SessionKind, number>> = {
  browser: 30,
  mobile: 90,
}
/** PRM-350 rule 3: the warning appears this many minutes before idle expiry. */
export const SESSION_WARN_MINUTES = 5
/** PRM-353 rule 5: one request, capped. */
export const SESSION_LIST_MAX = 50
/** PRM-353 rule 3: no activity for this long makes a session stale. */
export const SESSION_STALE_DAYS = 30

const MINUTE_MS = 60_000
const DAY_MS = 86_400_000

export interface SessionLimits {
  idleDays: number
  absoluteDays: number
}

/**
 * The two windows for one session. A workspace may shorten either one; nothing may lengthen them
 * beyond the product defaults, and a persistent session takes the larger idle window up to the
 * absolute limit.
 */
export function sessionLimits(input: {
  kind: SessionKind
  persistent?: boolean
  workspaceIdleDays?: number | null
}): SessionLimits {
  const base = input.persistent
    ? SESSION_PERSISTENT_IDLE_DAYS[input.kind]
    : SESSION_IDLE_DAYS[input.kind]
  const shortened =
    typeof input.workspaceIdleDays === 'number' && input.workspaceIdleDays > 0
      ? Math.min(base, input.workspaceIdleDays)
      : base
  // The mobile idle window in the spec (90 days) is longer than the absolute limit, so the
  // effective window is always the smaller of the two: idling out can never outlive the session.
  return {
    idleDays: Math.min(shortened, SESSION_ABSOLUTE_DAYS),
    absoluteDays: SESSION_ABSOLUTE_DAYS,
  }
}

export type SessionState = 'active' | 'expired' | 'revoked'

/** Revoked wins over expired: an ended session is ended, whatever the clock says. */
export function sessionState(session: AuthSession, nowMs: number): SessionState {
  if (session.revokedAt) return 'revoked'
  const absolute = Date.parse(session.absoluteExpiresAt)
  if (Number.isFinite(absolute) && nowMs >= absolute) return 'expired'
  const limits = sessionLimits({ kind: session.kind, persistent: session.persistent })
  const idleUntil = Date.parse(session.lastSeenAt) + limits.idleDays * DAY_MS
  if (Number.isFinite(idleUntil) && nowMs >= idleUntil) return 'expired'
  return 'active'
}

/**
 * Minutes left before the idle window closes, when the session is inside the warning window
 * (PRM-350 rule 3). Null outside it, and null for a session that already ended.
 */
export function warnMinutesLeft(session: AuthSession, nowMs: number): number | null {
  if (sessionState(session, nowMs) !== 'active') return null
  const limits = sessionLimits({ kind: session.kind, persistent: session.persistent })
  const idleUntil = Date.parse(session.lastSeenAt) + limits.idleDays * DAY_MS
  const absolute = Date.parse(session.absoluteExpiresAt)
  const until = Math.min(idleUntil, absolute)
  if (!Number.isFinite(until)) return null
  const left = until - nowMs
  if (left <= 0 || left > SESSION_WARN_MINUTES * MINUTE_MS) return null
  return Math.max(1, Math.ceil(left / MINUTE_MS))
}

export type RequestDecision =
  | { allow: true; touch: true }
  | { allow: false; reason: 'revoked' | 'expired'; signIn: true; returnPath: string }

/**
 * What a request from this session may do (PRM-350 rule 3, PRM-354 rule 3). An ended session is
 * refused on the very next request, not at a refresh, and the refusal keeps the return path so
 * the person lands where they were after signing in again.
 */
export function requestDecision(
  session: AuthSession,
  nowMs: number,
  returnPath = '/',
): RequestDecision {
  const state = sessionState(session, nowMs)
  if (state === 'active') return { allow: true, touch: true }
  return { allow: false, reason: state, signIn: true, returnPath }
}

/** PRM-353 rule 3: no activity for 30 days. */
export function isSessionStale(session: AuthSession, nowMs: number): boolean {
  const seen = Date.parse(session.lastSeenAt)
  if (!Number.isFinite(seen)) return false
  return nowMs - seen >= SESSION_STALE_DAYS * DAY_MS
}

export interface AuthSessionRow extends AuthSession {
  current: boolean
  state: SessionState
  stale: boolean
  minutesLeft: number | null
}

export interface SessionList {
  rows: AuthSessionRow[]
  /** True when more sessions exist than one page carries (PRM-353 rule 5). */
  capped: boolean
  total: number
  /** The current session, marked by id, not guessed from the device (rule 2). */
  currentId: string | null
}

/**
 * The session list: newest first, stale ones last, the current one marked by id (PRM-353 rules 1
 * to 3 and 5). Ended sessions stay in the list so a person can see what happened, and they sort
 * with the stale ones.
 */
export function listSessions(
  sessions: readonly AuthSession[],
  currentId: string | null,
  nowMs: number,
): SessionList {
  const rows: AuthSessionRow[] = sessions.map((s) => ({
    ...s,
    current: currentId !== null && s.id === currentId,
    state: sessionState(s, nowMs),
    stale: isSessionStale(s, nowMs),
    minutesLeft: warnMinutesLeft(s, nowMs),
  }))
  const rank = (row: AuthSessionRow) => (row.stale || row.state !== 'active' ? 1 : 0)
  rows.sort((a, b) => {
    const byRank = rank(a) - rank(b)
    if (byRank !== 0) return byRank
    const bySeen = Date.parse(b.lastSeenAt) - Date.parse(a.lastSeenAt)
    if (bySeen !== 0) return bySeen
    return a.id < b.id ? 1 : -1
  })
  return {
    rows: rows.slice(0, SESSION_LIST_MAX),
    capped: rows.length > SESSION_LIST_MAX,
    total: rows.length,
    currentId: rows.some((r) => r.current) ? currentId : null,
  }
}

/** PRM-353 rule 4 and PRM-354 rule 5: only the account owner ends a session. */
export function canEndSession(session: AuthSession, actorId: string): boolean {
  return session.actorId === actorId
}

/**
 * Ending all others (PRM-354 rule 2): the current session survives, everything else the person
 * owns is revoked. Returns the ids so the caller can report a count before confirming.
 */
export function sessionsToRevoke(
  sessions: readonly AuthSession[],
  actorId: string,
  keepId: string,
): string[] {
  return sessions
    .filter((s) => s.actorId === actorId && s.id !== keepId && !s.revokedAt)
    .map((s) => s.id)
}

/** PRM-355 rule 2: a removed member's sessions in that workspace end at once. */
export function revokedByMembershipRemoval(
  sessions: readonly AuthSession[],
  workspaceSessionIds: readonly string[],
): string[] {
  const inWorkspace = new Set(workspaceSessionIds)
  return sessions.filter((s) => inWorkspace.has(s.id) && !s.revokedAt).map((s) => s.id)
}

/**
 * What a membership change does to the person's sessions (PRM-355).
 *
 * Only a removal ends anything (rule 2). A downgrade narrows abilities per request and keeps the
 * session (rule 1), a promotion shows its new abilities on the next request (rule 4), and an owner
 * transfer leaves the previous owner signed in because they remain a member (rule 5).
 */
export type MembershipChange = 'downgrade' | 'promotion' | 'removal' | 'owner_transfer'

export interface MembershipEffect {
  /** Whether sessions end at all. */
  revoke: boolean
  /** The reason stored on the rows that end. */
  reason: 'membership_removed' | null
  /** The line the person sees when they are signed out, naming the workspace. */
  notice: { key: string; params: { workspace: string } } | null
}

export function membershipEffect(
  change: MembershipChange,
  workspaceName: string,
): MembershipEffect {
  if (change !== 'removal') return { revoke: false, reason: null, notice: null }
  return {
    revoke: true,
    reason: 'membership_removed',
    notice: { key: 'sessions.revoked.membership', params: { workspace: workspaceName } },
  }
}

/**
 * The sessions a removal ends (PRM-355 rule 2 and rule 3). A session started in the workspace ends,
 * and so does one that names no workspace, because it can act there. A session bound to a different
 * workspace is untouched, since roles are per workspace.
 */
export function sessionsEndedByRemoval(
  sessions: readonly AuthSession[],
  input: { actorId: string; workspaceId: string },
): string[] {
  return sessions
    .filter((s) => s.actorId === input.actorId && !s.revokedAt)
    .filter((s) => (s.workspaceId ?? null) === null || s.workspaceId === input.workspaceId)
    .map((s) => s.id)
}
