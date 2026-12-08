/**
 * Interruption and resume rules (spec 08 file 29, AMB-2900, 2901,
 * 2903, 2905, 2906). Pure and clock-injected; the web layer supplies
 * the interruption signals (tab hidden, audio interrupted, screen
 * locked) and the persistence.
 *
 * Privacy boundaries are structural (AMB-2905): the tracker never
 * stores an interruption's type, and nothing here can hold a call, a
 * contact, an app name or a notification. The type lives only in the
 * web layer's 24-hour local diagnostics buffer.
 *
 * AMB-2902 (resuming on a different device) and AMB-2904 (rooms) are
 * not implemented here: they need sync and room infrastructure.
 */

import { openDecision } from './end/closed-recovery'
import { STALE_BREAK_MINUTES } from './resume/break-away'
import {
  addInterruption,
  DIAGNOSTIC_TYPE_RETENTION_HOURS,
  emptyRecord,
  type InterruptionRecord,
} from './resume/interruption-record'

/** State is written at least this often (AMB-2900 rule 1). */
export const STATE_WRITE_INTERVAL_SECONDS = 15

/** Shorter than this, an interruption resumes by itself with no prompt (2901 rule 7). */
export const AUTO_RESUME_THRESHOLD_SECONDS = 3

/** An interruption during a break longer than this ends the stale break (2903 rule 4). */
export { STALE_BREAK_MINUTES }

/** Local diagnostics keep the interruption type this long, never synced (2905 rule 2). */
export const DIAGNOSTICS_RETENTION_HOURS = DIAGNOSTIC_TYPE_RETENTION_HOURS

/** What a reopen offers (AMB-2900 rules 2-3, AMB-1604 rules 1-3). */
export type RestoreDecision =
  | { kind: 'continue'; awaySeconds: number }
  | { kind: 'ended'; endedAtMs: number; mode: 'wrap-up' | 'journal-only' }

/**
 * Decides what reopening does with a persisted session. While the session's own
 * duration still has time left, the person is offered to continue from the last
 * recorded moment with the gap named. Once that duration has run out the session
 * ended at that moment, not at the last save, and the wrap up is offered inside
 * the window that follows it (AMB-1604 rules 1 to 3).
 */
export function decideRestore(input: {
  endedAtMs: number
  savedAtMs: number
  nowMs: number
}): RestoreDecision {
  if (input.nowMs < input.endedAtMs) {
    const awaySeconds = Math.max(0, Math.floor((input.nowMs - input.savedAtMs) / 1000))
    return { kind: 'continue', awaySeconds }
  }
  return {
    kind: 'ended',
    endedAtMs: input.endedAtMs,
    mode: openDecision(input.endedAtMs, input.nowMs),
  }
}

/** A glance away resumes without a dialogue (2901 rule 7). */
export function shouldAutoResume(interruptionSeconds: number): boolean {
  return interruptionSeconds < AUTO_RESUME_THRESHOLD_SECONDS
}

/** A break interrupted this long is stale and ends instead of resuming (2903 rules 3-4). */
export function isBreakStale(awaySeconds: number): boolean {
  return awaySeconds >= STALE_BREAK_MINUTES * 60
}

/**
 * What the session record keeps about interruptions (AMB-2905 rule 1):
 * a count, the total away time and the longest one. No type field
 * exists here by construction; a schema test pins that.
 */
export interface SessionInterruptionSummary {
  count: number
  totalAwaySeconds: number
  longestAwaySeconds: number
  /** Set when the session was restored after a crash or close (2900 rule 7). */
  restored?: boolean
  /** Set when the user turned automatic pausing off (2906 rules 2 and 7). */
  untracked?: boolean
}

/**
 * Tracks interruptions for one session. Durations only; the caller
 * reports the type to diagnostics separately and this class never
 * sees it.
 */
export class InterruptionTracker {
  private openSince: number | null = null
  private record: InterruptionRecord = emptyRecord()

  constructor(private readonly now: () => number) {}

  /** True while an interruption is open. */
  get interrupted(): boolean {
    return this.openSince !== null
  }

  /** Seconds since the current interruption began (0 when none). */
  currentAwaySeconds(): number {
    return this.openSince === null ? 0 : Math.max(0, (this.now() - this.openSince) / 1000)
  }

  /** Opens an interruption; a second signal while one is open is ignored. */
  begin(): void {
    if (this.openSince === null) this.openSince = this.now()
  }

  /**
   * Closes the open interruption and folds it into the totals. Returns
   * the away seconds (0 when nothing was open).
   */
  end(): number {
    if (this.openSince === null) return 0
    const away = this.currentAwaySeconds()
    this.openSince = null
    this.record = addInterruption(this.record, away)
    return away
  }

  /** The record-facing summary (2905 rule 4: time, never a score). */
  summary(extra?: { restored?: boolean; untracked?: boolean }): SessionInterruptionSummary {
    return {
      count: this.record.count,
      totalAwaySeconds: Math.round(this.record.totalAwaySeconds),
      longestAwaySeconds: Math.round(this.record.longestAwaySeconds),
      ...extra,
    }
  }
}
