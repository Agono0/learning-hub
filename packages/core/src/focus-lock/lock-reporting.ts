/**
 * Honest reporting for locked sessions (AMB-1305).
 *
 * A locked session is recorded like any other: `focusLock` and `endedEarly` are
 * the only lock facts stored, and no stat reads them. A locked session credits
 * exactly the same time as an unlocked one of the same length, no streak or
 * badge depends on the lock, and the stats filter is off by default.
 *
 * {@link auditLockCopy} is the checklist the spec asks for: every user-facing
 * string the lock owns is listed in {@link LOCK_COPY_STRINGS}, and the audit
 * rejects the words that would turn a neutral control into a reproach.
 */

/** The lock facts a caller may hand in when recording a session. */
export interface SessionLockFacts {
  focusLock?: boolean
  endedEarly?: boolean
  elapsedMs: number
}

/** The only two lock facts a session record keeps (rule 1). */
export interface LockRecord {
  focusLock: boolean
  endedEarly: boolean
}

/** Builds the session record's lock fields, and nothing beyond them. */
export function lockRecord(facts: SessionLockFacts): LockRecord {
  return {
    focusLock: facts.focusLock === true,
    endedEarly: facts.endedEarly === true,
  }
}

/** Credited focus time depends on elapsed time only, never on the lock. */
export function creditedFocusMinutes(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0
  return Math.floor(elapsedMs / 60_000)
}

/** The stats filter is off by default (rule 4). */
export const STATS_LOCK_FILTER_DEFAULT = false

/** The user's own curiosity filter. Off, it returns every session untouched. */
export function filterByLockUsage<T extends { focusLock?: boolean }>(
  sessions: readonly T[],
  filterOn: boolean,
): T[] {
  return filterOn ? sessions.filter((s) => s.focusLock === true) : [...sessions]
}

/** Weekly summaries stay silent about the lock unless the filter is on (rule 5). */
export function weeklySummaryMentionsLock(filterOn: boolean): boolean {
  return filterOn === true
}

/** Every lock-owned user-facing string, for the copy checklist (rule 7). */
export const LOCK_COPY_STRINGS = [
  'Focus lock',
  'Start locked',
  'The session ends at {time}. Exit any time with {key}.',
  'Locked until {time}. Exit any time with {key}.',
  'End session',
  'End and keep the elapsed time',
  'Session ended early',
  'Locked on {device}',
] as const

/** Words that would make the lock sound like a reproach (rule 6). */
export const LOCK_COPY_BANNED_TERMS = [
  'discipline',
  'commitment',
  'punishment',
  'guilt',
  'failure',
  'quit',
  'give up',
] as const

export interface CopyViolation {
  text: string
  term: string
}

/** Finds reproachful words in lock copy. Empty means the copy is neutral. */
export function auditLockCopy(strings: readonly string[]): CopyViolation[] {
  const out: CopyViolation[] = []
  for (const text of strings) {
    const lower = text.toLowerCase()
    for (const term of LOCK_COPY_BANNED_TERMS) {
      if (lower.includes(term)) out.push({ text, term })
    }
  }
  return out
}
