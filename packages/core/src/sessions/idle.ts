/**
 * Idle handling for reading sessions (spec 18.70 IDG-001 to IDG-003).
 *
 * The classification math is `classifyIdle` in `tasks/idle.ts` and the
 * subtraction is `applyIdleSubtraction`; this module is the reading session's
 * use of them: when to ask, what the three answers do to the session, where the
 * idle time comes from when the platform has no idle reader, and when an
 * unanswered question ends the session by itself.
 *
 * The thresholds are the task defaults, deliberately: the reading timer and the
 * task timer must agree, and a second reading-only constant is how they stop
 * agreeing.
 */

import { applyIdleSubtraction, classifyIdle, type IdleClassification } from '../tasks/idle'

export const IDLE_IGNORE_MS = 120_000
export const IDLE_DISCARD_MS = 600_000
/** IDG-002 rule 3: a hidden page counts as idle once it has been hidden this long. */
export const PAGE_HIDDEN_IDLE_MS = 10_000
/** IDG-003 rule 6: a question left unanswered this long ends the session. */
export const UNANSWERED_END_MS = 30 * 60_000

export type IdleAnswer = 'keep' | 'break' | 'discard'

export interface IdlePrompt {
  show: boolean
  classification: IdleClassification
  /** The buttons in the order they appear. */
  buttons: IdleAnswer[]
  /**
   * IDG-001 rule 6: Enter never discards, so the focused button is always Keep,
   * even when discard is the suggestion.
   */
  defaultFocus: IdleAnswer
  /** IDG-001 rule 7: the gap in words, never a millisecond count. */
  sentence: { key: string; params: Record<string, string> }
}

/**
 * The question, or no question. It is never shown in focus mode or exam mode
 * (IDG-003 rule 5), and never for a gap under the ignore threshold.
 */
export function idlePrompt(
  gapMs: number,
  opts: { focusMode?: boolean; examMode?: boolean } = {},
): IdlePrompt {
  const suppressed = opts.focusMode === true || opts.examMode === true
  const classification = classifyIdle(gapMs, {
    ignoreMs: IDLE_IGNORE_MS,
    discardMs: IDLE_DISCARD_MS,
  })
  const minutes = Math.max(1, Math.round(Math.max(0, gapMs) / 60_000))
  const sentence = { key: 'l7h.idle.sentence', params: { minutes: String(minutes) } }
  if (suppressed) {
    return { show: false, classification, buttons: [], defaultFocus: 'keep', sentence }
  }
  if (classification.verdict === 'active') {
    return { show: false, classification, buttons: [], defaultFocus: 'keep', sentence }
  }
  const buttons: IdleAnswer[] =
    classification.verdict === 'suggest-discard'
      ? ['discard', 'keep', 'break']
      : ['keep', 'break', 'discard']
  return { show: true, classification, buttons, defaultFocus: 'keep', sentence }
}

export interface PageActivity {
  /** Last scroll, key, pointer or touch on the reader. */
  lastActivityAt: number
  /** When the page became hidden, or null while it is visible. */
  hiddenSince: number | null
}

/**
 * IDG-002 rule 3: the in-page signal, for platforms with no idle reader. A
 * hidden page counts as idle from the moment it was hidden, because a reader
 * who switched tabs is not reading; a visible page counts from the last
 * activity, so reading a second screen without touching the page looks idle,
 * which is why the dialog only suggests and never discards by itself.
 */
export function pageIdleMs(activity: PageActivity, now: number): number {
  if (activity.hiddenSince !== null && now - activity.hiddenSince >= PAGE_HIDDEN_IDLE_MS) {
    return Math.max(0, now - activity.hiddenSince)
  }
  return Math.max(0, now - activity.lastActivityAt)
}

export interface OsIdle {
  idle_ms: number
  available: boolean
}

/**
 * IDG-002 rule 7: an unavailable platform read is unknown, not zero. Treating
 * it as zero would tell the reader they were never away, which is the one thing
 * a failed read cannot know.
 */
export function resolveIdleMs(osIdle: OsIdle, pageIdle: number): number {
  if (!osIdle.available || !Number.isFinite(osIdle.idle_ms)) return Math.max(0, pageIdle)
  return Math.max(0, osIdle.idle_ms)
}

export interface ReadingSessionClock {
  countedMs: number
  removedMs: number
  /** When the reader was last active, which is where a break ends the session. */
  lastActivityAt: number
}

export interface IdleOutcome {
  countedMs: number
  removedMs: number
  /** Set when the session ends: a break ends it at the last activity. */
  endedAt: number | null
}

/**
 * IDG-003 rule 3: what each answer does. Keep adds the whole gap, a break ends
 * the session at the last activity so the away time is not counted, and discard
 * removes the capped gap through the shared subtraction.
 */
export function answerIdle(
  session: ReadingSessionClock,
  answer: IdleAnswer,
  gapMs: number,
  classification: IdleClassification,
): IdleOutcome {
  if (answer === 'keep') {
    return {
      countedMs: session.countedMs + Math.max(0, gapMs),
      removedMs: session.removedMs,
      endedAt: null,
    }
  }
  if (answer === 'break') {
    return {
      countedMs: session.countedMs,
      removedMs: session.removedMs,
      endedAt: session.lastActivityAt,
    }
  }
  const subtracted =
    session.countedMs - applyIdleSubtraction(session.countedMs, classification, 'discard')
  return {
    countedMs: Math.max(0, session.countedMs - subtracted),
    removedMs: session.removedMs + subtracted,
    endedAt: null,
  }
}

/** IDG-003 rule 7: the summary in words, so the reader sees what was taken out. */
export function summaryWords(outcome: { countedMs: number; removedMs: number }): {
  key: string
  params: Record<string, string>
} {
  return {
    key: 'l7h.idle.summary',
    params: {
      counted: String(Math.round(outcome.countedMs / 60_000)),
      removed: String(Math.round(outcome.removedMs / 60_000)),
    },
  }
}

/**
 * IDG-003 rule 6: a session that never answers ends itself at the last activity
 * and says so, rather than counting the silence as reading.
 */
export function unansweredEndsAt(askedAt: number, answered: boolean, now: number): number | null {
  if (answered) return null
  return now - askedAt >= UNANSWERED_END_MS ? askedAt : null
}
