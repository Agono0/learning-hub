/**
 * A tutor stopping and returning (spec SOC-1106). Pure rules: no I/O and no clock.
 * Stopping cancels only what has not started, tells each affected learner once, and keeps every
 * session record already held. The stop is recorded as a time and a count of declined requests,
 * never as content. Returning is possible at any time, but it needs windows set again rather than
 * the old ones restored silently.
 */

/** Learners with a session inside this lead are told once when the tutor stops. */
export const STOP_NOTICE_LEAD_MS = 7 * 86_400_000
/** A tutor with a missed session inside this window is shown the guidance link when stopping. */
export const STOP_GUIDANCE_WINDOW_MS = 30 * 86_400_000

export interface StopRecord {
  stoppedAt: number
  declinedCount: number
  resumedAt: number | null
}

/** Stopping cancels a session only while it has not started; a session already held is unchanged. */
export function stopCancelsSession(startsAt: number, now: number): boolean {
  return startsAt > now
}

/**
 * The sessions a stop cancels: those that have not started and begin inside the notice lead. The
 * caller marks each one cancelled and writes one notice row per session (SOC-1106 rule 2).
 */
export function sessionsToCancel<T extends { startsAt: number }>(
  sessions: readonly T[],
  now: number,
): T[] {
  return sessions.filter((s) => s.startsAt > now && s.startsAt - now <= STOP_NOTICE_LEAD_MS)
}

/** How many learners get one notice each: those whose session inside the lead is cancelled. */
export function learnersToNotify(startAts: readonly number[], now: number): number {
  return startAts.filter((at) => at > now && at - now <= STOP_NOTICE_LEAD_MS).length
}

/** Stopping suggests the guidance material only after a missed session in the last 30 days. */
export function suggestsGuidance(missedAts: readonly number[], now: number): boolean {
  return missedAts.some((at) => at <= now && now - at <= STOP_GUIDANCE_WINDOW_MS)
}

/** The audit line a stop leaves: when it happened and how many open requests it declined. */
export function buildStopRecord(now: number, declinedCount: number): StopRecord {
  return {
    stoppedAt: now,
    declinedCount: Math.max(0, Math.trunc(declinedCount)),
    resumedAt: null,
  }
}

export type ResumeVerdict = { ok: true } | { ok: false; reason: 'no_windows' }

/** Returning needs windows set again; the old ones are never restored silently. */
export function judgeResume(windowCount: number): ResumeVerdict {
  return windowCount > 0 ? { ok: true } : { ok: false, reason: 'no_windows' }
}
