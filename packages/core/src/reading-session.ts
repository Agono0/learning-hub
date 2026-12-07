/**
 * Reading session idle handling (spec 18.70, IDG-002 and IDG-003).
 *
 * A reading session counts the time between activity signals. When the reader comes back after a
 * gap, the gap is classified with the SAME task-idle math (`tasks/idle.ts`, IDG-001) so the task
 * timer and the reading timer never disagree (IDG-003 rule 1, defaults 2 min ignore / 10 min
 * discard, no reading-specific constants):
 *
 * - under 2 minutes the gap is simply counted, nothing is asked (rule 2);
 * - from 2 to under 10 minutes the session holds the gap aside and asks "Were you still
 *   reading?" when the user returns (rule 4: on return, never as a notification while away);
 * - at 10 minutes or more the same question is asked with Discard the suggested answer.
 *
 * Answers map to the dialog's actions: Keep (`assign`) adds the whole gap, Break (`break`) ends
 * the session at the last activity, Discard (`discard`) removes up to the 10-minute cap via
 * `applyIdleSubtraction` (rule 3). A question left unanswered for 30 minutes ends the session at
 * the last activity on its own (rule 6). Under Max Focus the gate is suppressed and the gap is
 * not counted either, because in focus mode only visible time counts (rule 5).
 *
 * The summary numbers are plain minutes so the UI can word them in either locale ("Counted 42
 * min, removed 10 min", rule 7).
 *
 * Pure: dates and milliseconds in, session state out. No clock reads, no timers, no DOM.
 */
import { applyIdleSubtraction, classifyIdle, type IdleClassification } from './tasks/idle'

/** The unanswered-question timeout (IDG-003 rule 6). */
export const IDLE_ANSWER_TIMEOUT_MS = 30 * 60_000

export type ReadingIdleAction = 'assign' | 'break' | 'discard'

/** A gap the reader must classify before the session goes on. */
export interface PendingReadingGap {
  /** The full gap in ms. */
  idleMs: number
  /** The shared gate's verdict for this gap. */
  classification: IdleClassification
  /** When the question was raised (the return moment). */
  promptedAt: string
}

export interface ReadingSession {
  startedAt: string
  /** The last reader activity that counted toward the session. */
  lastActivityAt: string
  /** Counted reading ms, gaps resolved as reading included. */
  countedMs: number
  /** Total ms removed by discards (for the summary words). */
  removedMs: number
  /** A gap waiting for the reader's answer, if any. */
  pending: PendingReadingGap | null
  /** Set when the session is over (Break, or the 30-minute unanswered timeout). */
  endedAt: string | null
  /** True when the session ended itself after an unanswered question (rule 6). */
  autoEnded: boolean
}

export function startReadingSession(now: Date): ReadingSession {
  return {
    startedAt: now.toISOString(),
    lastActivityAt: now.toISOString(),
    countedMs: 0,
    removedMs: 0,
    pending: null,
    endedAt: null,
    autoEnded: false,
  }
}

export interface NoteActivityResult {
  session: ReadingSession
  /** The gap classification to show when a question was raised, else null. */
  prompted: IdleClassification | null
}

/**
 * Feed one activity signal (scroll, key, pointer, touch, or the page becoming visible again;
 * IDG-002 rule 3). The gap since the last activity is classified first:
 *
 * - below the ignore threshold it is counted silently;
 * - at/over it, the gap is held in `pending` and returned as `prompted` so the UI can ask the
 *   question; the gap counts toward nothing until the answer arrives;
 * - under Max Focus the gate is suppressed (the core says why) and the gap is not counted, so a
 *   locked session never absorbs lock time (IDG-003 rule 5).
 *
 * An unanswered question freezes the session: activity during `pending` only updates the return
 * timestamp bookkeeping through `resolveReadingGap`/`tickReadingSession`, never double-counts.
 */
export function noteReaderActivity(
  session: ReadingSession,
  now: Date,
  options: { maxFocusActive?: boolean } = {},
): NoteActivityResult {
  if (session.endedAt || session.pending) return { session, prompted: null }
  const lastMs = Date.parse(session.lastActivityAt)
  const gap = Math.max(0, now.getTime() - lastMs)
  const classification = classifyIdle(gap, undefined, { maxFocusActive: options.maxFocusActive })

  if (classification.verdict === 'active') {
    // Jitter (or a Max Focus gap): never prompt. Count the gap only outside Max Focus.
    const counted = options.maxFocusActive ? 0 : gap
    return {
      session: {
        ...session,
        countedMs: session.countedMs + counted,
        lastActivityAt: now.toISOString(),
      },
      prompted: null,
    }
  }

  // A real gap: hold it aside until the reader answers (rule 4).
  return {
    session: {
      ...session,
      pending: { idleMs: gap, classification, promptedAt: now.toISOString() },
    },
    prompted: classification,
  }
}

/**
 * Apply the reader's answer (IDG-003 rule 3, the same outcomes as `applyIdleSubtraction`):
 * Keep adds the whole gap; Break ends the session at the last activity (the gap counts for
 * nothing); Discard removes the capped share of the gap and counts the rest.
 */
export function resolveReadingGap(
  session: ReadingSession,
  action: ReadingIdleAction,
): ReadingSession {
  const pending = session.pending
  if (!pending || session.endedAt) return session
  const base = { ...session, pending: null }

  if (action === 'assign') {
    return {
      ...base,
      countedMs: session.countedMs + pending.idleMs,
      lastActivityAt: pending.promptedAt,
    }
  }
  if (action === 'break') {
    return { ...base, endedAt: session.lastActivityAt }
  }
  // discard: the tentative tracked time is counted + the gap; the cap protects the day.
  const tentative = session.countedMs + pending.idleMs
  const kept = applyIdleSubtraction(tentative, pending.classification, 'discard')
  return {
    ...base,
    countedMs: kept,
    removedMs: session.removedMs + (tentative - kept),
    lastActivityAt: pending.promptedAt,
  }
}

/**
 * Advance the clock without activity: a question left unanswered for 30 minutes ends the
 * session at the last activity and says so (rule 6). Already-ended sessions stay put.
 */
export function tickReadingSession(session: ReadingSession, now: Date): ReadingSession {
  if (session.endedAt || !session.pending) return session
  const waited = now.getTime() - Date.parse(session.pending.promptedAt)
  if (waited < IDLE_ANSWER_TIMEOUT_MS) return session
  return { ...session, pending: null, endedAt: session.lastActivityAt, autoEnded: true }
}

/**
 * Whether the idle question is suppressed because the Max Focus lock may be on.
 *
 * The reader asks this page to protect a session from interruption; the lock is what says so.
 * A lock read that has not answered is not evidence that no lock is on, and the two ways of
 * being wrong do not cost the same:
 *
 * - read it as "no lock" and the app asks an idle question in a session the learner asked to
 *   protect. The promise is broken, and the learner is interrupted at the moment they were
 *   most deliberate about.
 * - read it as "locked" and a stretch of focus goes uncounted until the read answers. A number
 *   is briefly lower than the truth.
 *
 * So an unresolved read (pending or failed) counts as protected. `success` is the only status
 * that can say "no lock is on", because it is the only one that heard an answer.
 */
export function focusLockSuppressesIdle(
  lock: { active: boolean; mode: string } | null | undefined,
  status: 'pending' | 'error' | 'success',
): boolean {
  if (status !== 'success') return true
  return lock?.active === true && lock.mode === 'max'
}

/** The summary numbers (rule 7): whole counted minutes and whole removed minutes. */
export function readingSessionSummary(session: ReadingSession): {
  countedMin: number
  removedMin: number
} {
  return {
    countedMin: Math.floor(session.countedMs / 60_000),
    removedMin: Math.floor(session.removedMs / 60_000),
  }
}
