/**
 * A session timeout policy (STO-001 to STO-003, spec 15.49).
 *
 * The workspace rule that sessions must not live forever: an owner-set maximum
 * session age, how it applies, and the honest moment it bites.
 *
 * The rules this module holds:
 *
 * - The setting is a duration from a stated set, off by default, per workspace
 *   (rule 1): a workspace of study notes and one holding payroll data are not the
 *   same risk.
 * - Turning it on or tightening it shows what will happen first: how many current
 *   sessions exceed the new age and that they will be ended (rule 2).
 * - The timeout counts from sign-in, not from last activity, and the setting says
 *   so in one line (rule 3): an idle timeout is a different policy.
 */

/** The durations an owner may choose from, in hours; `null` is off. */
export const SESSION_TIMEOUT_HOURS = [null, 24, 72, 168, 720] as const

const HOUR_MS = 60 * 60 * 1000

export type SessionTimeoutDecision =
  | {
      ok: true
      maxAgeHours: number
      /** Rule 2. */
      announceBeforeEnforce: { sessionsAffected: number; willBeEnded: true }
      /** Rule 3. */
      countsFrom: 'sign-in'
      idleTimeout: false
      audit: { action: 'workspace.session_timeout.changed'; maxAgeHours: number }
    }
  | {
      ok: true
      maxAgeHours: null
      off: true
      audit: { action: 'workspace.session_timeout.changed'; maxAgeHours: null }
    }
  | { ok: false; reason: string }

/** Set the maximum session age. Owner only, from the stated set (rule 1). */
export function decideSessionTimeout(input: {
  actorIsOwner: boolean
  maxAgeHours: number | null
  sessions: ReadonlyArray<{ signedInAt: string }>
  now: string
}): SessionTimeoutDecision {
  if (!input.actorIsOwner) return { ok: false, reason: 'only the owner sets the session timeout' }
  if (input.maxAgeHours === null) {
    return {
      ok: true,
      maxAgeHours: null,
      off: true,
      audit: { action: 'workspace.session_timeout.changed', maxAgeHours: null },
    }
  }
  if (!(SESSION_TIMEOUT_HOURS as readonly (number | null)[]).includes(input.maxAgeHours)) {
    return {
      ok: false,
      reason: `choose a timeout from ${SESSION_TIMEOUT_HOURS.filter((h) => h !== null).join(', ')} hours, or off`,
    }
  }
  const affected = sessionsToEnd({
    sessions: input.sessions,
    maxAgeHours: input.maxAgeHours,
    now: input.now,
  })
  return {
    ok: true,
    maxAgeHours: input.maxAgeHours,
    announceBeforeEnforce: { sessionsAffected: affected.length, willBeEnded: true },
    countsFrom: 'sign-in',
    idleTimeout: false,
    audit: { action: 'workspace.session_timeout.changed', maxAgeHours: input.maxAgeHours },
  }
}

/** Sessions older than the maximum, counted from sign-in (rule 3). */
export function sessionsToEnd(input: {
  sessions: ReadonlyArray<{ signedInAt: string }>
  maxAgeHours: number
  now: string
}): Array<{ signedInAt: string }> {
  const now = new Date(input.now).getTime()
  const limit = input.maxAgeHours * HOUR_MS
  return input.sessions.filter((session) => now - new Date(session.signedInAt).getTime() > limit)
}

/** Rule 3: the line under the setting. */
export function sessionTimeoutNote(input: { maxAgeHours: number | null }): string {
  return input.maxAgeHours === null
    ? 'Sessions do not expire on a schedule. Members can end them by hand.'
    : `Sessions end ${input.maxAgeHours} hours after sign-in, counted from sign-in rather than from last activity.`
}

/**
 * STO-003: the sign-in history must name this ending. A session ended by the
 * policy reads as a timeout, not as a revocation by a person.
 */
export function timeoutEndingKind(): { kind: 'session-timeout'; attributedToAPerson: false } {
  return { kind: 'session-timeout', attributedToAPerson: false }
}
