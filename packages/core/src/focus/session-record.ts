/**
 * Focus session records (AMB-900): what a session is and the rules for
 * writing and editing one.
 *
 * Privacy by construction (rule 5): the record carries only the fixed
 * field set below. There is no field for window titles, app names, file
 * paths or keystrokes, so those can never be recorded by accident.
 *
 * Durations are stored in SECONDS (AMB-907 rule 5): rounding to whole
 * minutes happens at display, never in storage.
 */

/** Seconds under which a session is discarded and never written (rule 3). */
import { recordedSplit } from './breaks/break-boundary'
import { endedEarly } from './session-history'

export const MIN_SESSION_SECONDS = 60

/** Direct-edit window; older edits are marked as corrections (rule 4). */
export const SESSION_EDIT_WINDOW_DAYS = 7

export interface FocusSessionRecord {
  /** Stable id (nanoid/ulid); sync merges never duplicate (rule 6). */
  id: string
  /** ISO timestamps. */
  startedAt: string
  endedAt: string
  /**
   * Local calendar date at the start, 'YYYY-MM-DD' (AMB-902 rule 6:
   * time zone changes never move past sessions; AMB-907 rule 1: a session
   * counts toward the local date of its start, even across midnight).
   */
  localDate: string
  plannedMinutes: number
  /** Seconds the timer actually ran; pauses never count (rule 2). */
  focusedSeconds: number
  /** Number of pause breaks taken. */
  breaks: number
  taskId?: string
  /** Label copy kept so a deleted task never deletes the session (rule 7). */
  taskLabel?: string
  /** Habit the session was started from (AMB-401 rule 5), by id so a rename keeps history. */
  habitId?: number
  courseId?: string
  /** 1..5, optional. */
  rating?: number
  roomId?: string
  noteId?: string
  /** Set when a session older than the edit window is changed (rule 4). */
  correctedAt?: string
  /**
   * Interruption facts (AMB-2905 rule 1): count, total and longest away
   * time, in seconds, with no type. Absent = none recorded.
   */
  interruptions?: SessionInterruptionStats
  /** True when the session was restored after a close or crash (AMB-2900 rule 7). */
  restored?: boolean
  /** Scene used, by name, copied so a later pack update never rewrites history (AMB-4000 rule 5). */
  sceneName?: string
  /** Stopped before the planned length (AMB-4000 rule 1), computed from focused time. */
  endedEarly?: boolean
  /** True when automatic pausing was off, so interruptions were not tracked (AMB-2906). */
  interruptionsUntracked?: boolean
  /**
   * Break time past the 40 percent cap, in seconds (AMB-2504 rule 4), so a long idle break does
   * not distort the session length. Absent = the break was inside the cap.
   */
  awaySeconds?: number
}

/** Time only, never a score or a deduction (AMB-2905 rule 4). */
export interface SessionInterruptionStats {
  count: number
  totalAwaySeconds: number
  longestAwaySeconds: number
}

/** One span of running (unpaused) timer time. */
export interface TimerSegment {
  startedAt: string
  endedAt: string
}

/** Focused seconds from running segments only; paused gaps never count (rule 2). */
export function focusedSecondsFromSegments(segments: readonly TimerSegment[]): number {
  let total = 0
  for (const seg of segments) {
    const ms = Date.parse(seg.endedAt) - Date.parse(seg.startedAt)
    if (Number.isFinite(ms) && ms > 0) total += ms
  }
  return Math.round(total / 1000)
}

/** Rule 3: sub-minute sessions are accidental taps and never written. */
export function shouldDiscardSession(focusedSeconds: number): boolean {
  return focusedSeconds < MIN_SESSION_SECONDS
}

export function validateRating(rating: unknown): rating is number {
  return typeof rating === 'number' && Number.isInteger(rating) && rating >= 1 && rating <= 5
}

export interface SessionEdit {
  /** New end time or focused length; only length fields may change. */
  endedAt?: string
  focusedSeconds?: number
  rating?: number | null
  /** Links a wrap-up note to the session (AMB-1601); null unlinks. */
  noteId?: string | null
}

export interface SessionEditResult {
  record: FocusSessionRecord
  /** True when the edit landed outside the window and is a correction. */
  correction: boolean
}

/**
 * Applies the session edit rules (rule 4): within 7 days of the session the
 * length and rating may change directly; editing an older session keeps the
 * change but stamps correctedAt so the log marks it as a correction.
 */
export function applySessionEdit(
  record: FocusSessionRecord,
  edit: SessionEdit,
  now: Date,
): SessionEditResult {
  const next: FocusSessionRecord = { ...record }
  if (edit.focusedSeconds !== undefined) {
    if (!Number.isFinite(edit.focusedSeconds) || edit.focusedSeconds < 0) {
      throw new Error('focusedSeconds must be a non-negative number')
    }
    next.focusedSeconds = Math.round(edit.focusedSeconds)
  }
  if (edit.endedAt !== undefined) {
    if (!Number.isFinite(Date.parse(edit.endedAt))) throw new Error('endedAt must be a timestamp')
    if (Date.parse(edit.endedAt) < Date.parse(record.startedAt)) {
      throw new Error('endedAt must not be before startedAt')
    }
    next.endedAt = edit.endedAt
  }
  if (edit.rating !== undefined) {
    if (edit.rating === null) delete next.rating
    else if (validateRating(edit.rating)) next.rating = edit.rating
    else throw new Error('rating must be an integer 1..5')
  }
  if (edit.noteId !== undefined) {
    if (edit.noteId === null) delete next.noteId
    else next.noteId = edit.noteId
  }
  const ageMs = now.getTime() - Date.parse(record.startedAt)
  const correction = ageMs > SESSION_EDIT_WINDOW_DAYS * 24 * 60 * 60 * 1000
  if (correction) next.correctedAt = now.toISOString()
  return { record: next, correction }
}

/** Builds a record from a finished timer run; caller discards when null. */
export function buildSessionRecord(input: {
  id: string
  segments: readonly TimerSegment[]
  plannedMinutes: number
  breaks: number
  /** Total break seconds; what exceeds the cap is kept as `awaySeconds` (AMB-2504 rule 4). */
  breakSeconds?: number
  localDate: string
  taskId?: string
  taskLabel?: string
  habitId?: number
  courseId?: string
  rating?: number
  roomId?: string
  noteId?: string
  interruptions?: SessionInterruptionStats
  restored?: boolean
  interruptionsUntracked?: boolean
  sceneName?: string
}): FocusSessionRecord | null {
  const focusedSeconds = focusedSecondsFromSegments(input.segments)
  if (shouldDiscardSession(focusedSeconds)) return null
  const first = input.segments[0]
  const last = input.segments[input.segments.length - 1]
  if (input.rating !== undefined && !validateRating(input.rating)) {
    throw new Error('rating must be an integer 1..5')
  }
  const split = recordedSplit({
    sessionSeconds: focusedSeconds + (input.breakSeconds ?? 0),
    breakSeconds: input.breakSeconds ?? 0,
  })
  return {
    id: input.id,
    startedAt: first.startedAt,
    endedAt: last.endedAt,
    localDate: input.localDate,
    plannedMinutes: input.plannedMinutes,
    focusedSeconds,
    breaks: input.breaks,
    ...(input.taskId ? { taskId: input.taskId } : {}),
    ...(input.taskLabel ? { taskLabel: input.taskLabel } : {}),
    ...(input.habitId ? { habitId: input.habitId } : {}),
    ...(input.courseId ? { courseId: input.courseId } : {}),
    ...(input.rating !== undefined ? { rating: input.rating } : {}),
    ...(input.roomId ? { roomId: input.roomId } : {}),
    ...(input.noteId ? { noteId: input.noteId } : {}),
    // Only a session that was interrupted carries the stats (a clean one stays small).
    ...(input.interruptions && input.interruptions.count > 0
      ? { interruptions: input.interruptions }
      : {}),
    ...(input.sceneName ? { sceneName: input.sceneName } : {}),
    ...(endedEarly(focusedSeconds, input.plannedMinutes) ? { endedEarly: true } : {}),
    ...(input.restored ? { restored: true } : {}),
    ...(input.interruptionsUntracked ? { interruptionsUntracked: true } : {}),
    ...(split.awaySeconds > 0 ? { awaySeconds: Math.round(split.awaySeconds) } : {}),
  }
}
