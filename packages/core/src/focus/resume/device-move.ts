/**
 * Resuming a session on another device (spec 08 file 29, AMB-2902). A move,
 * never a copy: the timer position travels, the scene and sound stay local.
 */
import type { FocusSessionSnapshot } from '../session'

/** Rule 1 and rule 6: a move never loses more than this much, and it shows up within it. */
export const MOVE_WINDOW_SECONDS = 15

/** Rule 3: everything that travels with a session to another device. */
export interface MovedSession {
  elapsedSeconds: number
  subject: string | null
  breakIntervalMin: number
  breakLengthMin: number | null
  /**
   * How long the session was planned to run. It travels because the length **is** the session: a
   * 25-minute block that comes back as 50 on the other device is not the same session, and the person
   * who asked to continue it did not ask for a different one. The scene, the sound and the volume stay
   * behind because they are the room rather than the session, and notes stay behind because they were
   * written where they were written.
   *
   * Null is the length of a move published before this field existed, and only that: nothing writes
   * null, and the receiving device falls back to its own draft length rather than inventing one.
   */
  plannedMinutes: number | null
}

/** Rule 3: what stays on the device that receives the move. */
export const LOCAL_TO_DEVICE = ['sceneId', 'sceneName', 'soundSummary', 'volumePct'] as const

export function movedSession(input: {
  elapsedSeconds: number
  subject: string | null
  breakIntervalMin: number
  breakLengthMin: number | null
  plannedMinutes: number | null
}): MovedSession {
  return {
    elapsedSeconds: Math.max(0, Math.floor(input.elapsedSeconds)),
    subject: input.subject,
    breakIntervalMin: input.breakIntervalMin,
    breakLengthMin: input.breakLengthMin,
    plannedMinutes:
      input.plannedMinutes === null ? null : Math.max(1, Math.floor(input.plannedMinutes)),
  }
}

/** Rule 4: the new device's break settings win for the rest of the session, stated once. */
export function reconcileBreaks(
  incoming: { breakIntervalMin: number; breakLengthMin: number | null },
  local: { breakIntervalMin: number; breakLengthMin: number | null },
): { breakIntervalMin: number; breakLengthMin: number | null; note: string | null } {
  const differs =
    incoming.breakIntervalMin !== local.breakIntervalMin ||
    incoming.breakLengthMin !== local.breakLengthMin
  return {
    breakIntervalMin: local.breakIntervalMin,
    breakLengthMin: local.breakLengthMin,
    note: differs ? 'Breaks on this device are used for the rest of this session.' : null,
  }
}

/** Rule 2 and rule 5: a move stops the first device, which says only that it moved. */
export function afterMove(): { firstDevice: 'stopped'; note: string; runningDevices: 1 } {
  return {
    firstDevice: 'stopped',
    note: 'This session moved to another device.',
    runningDevices: 1,
  }
}

/**
 * Rule 5: where the device that lost the session records it, so the next time that tab is looked at
 * it says only that the session moved, once. `recordMove` below is the writer; `moveNotice` is the
 * reader, and `MovedSessionNotice` is the one surface that renders it.
 */
export const MOVE_NOTICE_KEY = 'focus.session.moved.v1'

/** Rule 5: the value the losing device records. Its presence is the whole fact. */
export const MOVE_NOTICE_FLAG = '1'

/** The smallest store the writer needs: `localStorage` in the app, a `Map` in a test. */
export interface MoveStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/**
 * Rule 5's writer, and the reason it exists: `MovedSessionNotice` was a surface with no producer -
 * it read a key nothing in production wrote, so the line could never appear. This is the thing a
 * transport calls on the device that lost the session when the move completes; the transport itself
 * is F22's prerequisite and is not in the tree.
 *
 * Idempotent on purpose: a second move recorded before the tab was looked at is the same one fact,
 * not two, and the reader clears it exactly once.
 */
export function recordMove(store: MoveStore): 'recorded' | 'already-recorded' {
  if (store.getItem(MOVE_NOTICE_KEY) !== null) return 'already-recorded'
  store.setItem(MOVE_NOTICE_KEY, MOVE_NOTICE_FLAG)
  return 'recorded'
}

/** Rule 5: the line the tab that was resumed reads, or null when nothing moved. */
export function moveNotice(flag: string | null): string | null {
  return flag === null ? null : afterMove().note
}
/** Rule 7: notes stay with the device that wrote them. */
export function notesFollowSession(): false {
  return false
}

/**
 * The other half of a move: the machine the receiving device builds from the frame it claimed.
 *
 * This lives beside the frame for the reason the frame lives here at all - the module that says
 * what travels is the module that says what the far side makes of it. A caller assembling these
 * segments itself would be a second place deciding what a running session is, and the two would
 * drift.
 *
 * One segment, ending at the moment of the claim: a move carries a position, not a history, so the
 * receiving device has no segments to inherit and must not invent them. The rhythm is the one
 * `reconcileBreaks` settles - this device's, with the note when they differ (rule 4) - and the
 * next break is due one interval of *focused* time from the start of the session, which the
 * resumed position already counts towards.
 */
export function resumeFromMove(
  move: MovedSession,
  local: { breakIntervalMin: number; breakLengthMin: number | null; plannedMinutes: number },
  nowMs: number,
): {
  snapshot: FocusSessionSnapshot
  breaks: { breakIntervalMin: number; breakLengthMin: number | null }
  plannedMinutes: number
  note: string | null
} {
  const breaks = reconcileBreaks(move, local)
  const elapsedMs = Math.max(0, Math.floor(move.elapsedSeconds)) * 1000
  return {
    snapshot: {
      savedAtMs: nowMs,
      phase: 'running',
      paused: false,
      segments: [
        {
          startedAt: new Date(nowMs - elapsedMs).toISOString(),
          endedAt: new Date(nowMs).toISOString(),
        },
      ],
      runningSince: nowMs,
      breakStartedAt: 0,
      breakSecondsTotal: 0,
      breakCount: 0,
      // null = no automatic break, the same spelling `snapshot()` uses for Infinity.
      nextBreakAtFocused: breaks.breakIntervalMin > 0 ? breaks.breakIntervalMin * 60 : null,
    },
    breaks: { breakIntervalMin: breaks.breakIntervalMin, breakLengthMin: breaks.breakLengthMin },
    // The session's own length, unless the move predates the field and has none to give.
    plannedMinutes: move.plannedMinutes ?? Math.max(1, Math.floor(local.plannedMinutes)),
    note: breaks.note,
  }
}
