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

/* -------------------------------------------------------------------------- *
 * Member sessions and devices (DVC-001 to DVC-003, spec 15.26).
 *
 * These rules used to live in `auth/sessions.ts`, a second implementation of the same
 * rule set on a different row shape (`SessionRow` with `memberId` and `endedAt`). The
 * routes reach this module, so the admin-facing rules live here now and the duplicate
 * is gone. `memberId` became `actorId` and `endedAt === null` became `revokedAt === null`;
 * no rule changed.
 * -------------------------------------------------------------------------- */

/** DVC-001 rule 2: the place is honest about how wrong it can be. */
export const PLACE_DERIVATION =
  'The place is a rough guess from the network address a session signed in from. It can be wrong by a city or more, and it is never exact.'

/** DVC-001 rule 4: an unfamiliar row carries its own remedy. */
export const UNFAMILIAR_SESSION_ACTIONS = [
  { action: 'sign out this session', why: 'ends it now' },
  {
    action: 'change your password',
    why: 'signing out does not change a password someone else knows',
  },
] as const

/** DVC-002 rule 2: both choices are stated in one line each, before the action. */
export function endAllChoices(): readonly { choice: string; consequence: string }[] {
  return [
    {
      choice: 'Keep this device signed in',
      consequence: 'Every other device is signed out now; this one keeps working.',
    },
    {
      choice: 'Sign out everywhere, including this device',
      consequence: 'Every device is signed out now, and you will sign in again here.',
    },
  ]
}

/** DVC-002 rule 3: the worried case says signing out is not enough and links the password change. */
export function endAllConfirmation(input: { keptCurrent: boolean; passwordChangeLink: string }): {
  line: string
  link: string
} {
  const line = input.keptCurrent
    ? 'Signed out on every other device. This device is still signed in.'
    : 'Signed out on every device, including this one.'
  return {
    line: `${line} Signing out does not change your password. If someone else has it, change it too.`,
    link: input.passwordChangeLink,
  }
}

/** DVC-002 rule 2: ending all, keeping the current session only when asked. */
export function endAllSessions(input: {
  actorId: string
  currentSessionId: string
  keepCurrent: boolean
  at: string
  sessions: readonly AuthSession[]
}): { endedIds: string[]; keptId: string | null } {
  const mine = input.sessions.filter((s) => s.actorId === input.actorId && !s.revokedAt)
  const endedIds = mine
    .filter((s) => !(input.keepCurrent && s.id === input.currentSessionId))
    .map((s) => s.id)
  return {
    endedIds,
    keptId:
      input.keepCurrent && mine.some((s) => s.id === input.currentSessionId)
        ? input.currentSessionId
        : null,
  }
}

/** DVC-003 rule 2: what an admin may see is counts and times. */
export function adminSessionSummary(input: {
  actorId: string
  sessions: readonly AuthSession[]
}): {
  activeCount: number
  lastActiveAt: string | null
  showsPlaces: false
  showsDevices: false
} {
  const mine = input.sessions.filter((s) => s.actorId === input.actorId && !s.revokedAt)
  const lastActiveAt = mine.reduce<string | null>(
    (latest, s) => (latest === null || s.lastSeenAt > latest ? s.lastSeenAt : latest),
    null,
  )
  return { activeCount: mine.length, lastActiveAt, showsPlaces: false, showsDevices: false }
}

export type AdminSessionEnd =
  | {
      ok: true
      endedCount: number
      audit: Record<string, unknown>
      memberEmail: { workspaceName: string; line: string }
    }
  | { ok: false; reason: string; path?: string }

/** DVC-003 rules 1, 3, 4 and 5: end-all with a reason, audited, emailed, and never the last owner. */
export function adminEndMemberSessions(input: {
  workspaceName: string
  adminId: string
  targetMemberId: string
  targetIsLastOwner: boolean
  reason: string
  at: string
  sessions: readonly AuthSession[]
}): AdminSessionEnd {
  if (input.reason.trim() === '') {
    return { ok: false, reason: "A reason is required to end a member's sessions." }
  }
  if (input.targetIsLastOwner) {
    return {
      ok: false,
      reason:
        "This member is the workspace's last owner. Ending their sessions would strand the workspace.",
      path: 'Transfer ownership first, then end the sessions.',
    }
  }
  const active = input.sessions.filter(
    (s) => s.actorId === input.targetMemberId && !s.revokedAt,
  )
  return {
    ok: true,
    endedCount: active.length,
    audit: {
      actor: input.adminId,
      member: input.targetMemberId,
      reason: input.reason,
      endedCount: active.length,
      at: input.at,
    },
    memberEmail: {
      workspaceName: input.workspaceName,
      line: `An admin of ${input.workspaceName} signed you out on all devices. Reason: ${input.reason}.`,
    },
  }
}

/** DVC-003 rule 4: the two admin actions are kept apart and said to be different. */
export function adminActionsCompared(): readonly { action: string; does: string }[] {
  return [
    {
      action: 'End sessions',
      does: 'signs the member out everywhere; they can sign in again at once',
    },
    {
      action: 'Suspend member',
      does: 'stops the member signing in at all until an admin lifts it; a separate action with its own consequences',
    },
  ]
}

/**
 * DVC-002 rules 1 and 5: an ended session is refused on the next request and on refresh.
 * The sentence is the member's, so it stays here with the rule rather than in a screen.
 */
export function sessionUsable(session: AuthSession): { usable: boolean; reason?: string } {
  if (session.revokedAt) {
    return { usable: false, reason: 'This session was signed out. Sign in again to continue.' }
  }
  return { usable: true }
}
