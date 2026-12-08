/**
 * Focus session lifecycle (AMB-2700, 2701, 2705, 2706, 2500, 2505,
 * 1600): a pure, DOM-free state machine from draft to wrap-up.
 *
 * Phases: draft → countdown → running → break → ended (break loops back
 * to running). Time is injected (`now` in ms) so the machine is
 * unit-testable and never reads the clock itself; the caller ticks it
 * from a timer and on every user action.
 *
 * Accounting rules the machine enforces:
 * - Countdown time is never part of the session (AMB-2701 rule 4): no
 *   timer segment exists until running starts.
 * - Focused seconds come from running segments only; breaks pause the
 *   timer and are recorded separately (AMB-2500 rules 2 and 6, AMB-900
 *   rule 2), matching buildSessionRecord/focusedSecondsFromSegments.
 * - Auto-break: when breaks are on, the machine enters break by itself
 *   at each interval boundary (AMB-2500: "a session can be set to pause
 *   itself"). With a fixed break length the machine flags
 *   `breakLengthReached` but stays in break until the user resumes -
 *   a break never ends on its own without the user being told (rule 4),
 *   and telling is the UI's job.
 * - Ending early is always allowed and never a penalty (AMB-2706);
 *   sub-minute focus time discards the record (AMB-900 rule 3 via
 *   buildSessionRecord).
 * - Discard (AMB-2706) drops everything and keeps nothing; notes are the
 *   caller's concern (rule 5 keeps them as unattached notes).
 *
 * Defaults (AMB-2505 rule 1): breaks on at 45/5, countdown off
 * (AMB-2701 rule 1). Presets (AMB-2705) store length, scene, sound,
 * volume, break rhythm and countdown - never record-keeping - capped
 * at 10 per mode list (rule 4).
 */

import { dueWithinBoundary } from './breaks/break-boundary'
import {
  buildSessionRecord,
  type FocusSessionRecord,
  type SessionInterruptionStats,
  type TimerSegment,
} from './session-record'

export type SessionPhase = 'draft' | 'countdown' | 'running' | 'break' | 'ended'

/** Break interval choices in minutes; 0 = off (AMB-2500 rule 1). */
export const BREAK_INTERVALS_MIN = [0, 20, 30, 45, 60, 90] as const
/** Fixed break lengths in minutes; null = open ended (AMB-2500 rule 3). */
export const BREAK_LENGTHS_MIN = [3, 5, 10] as const
/** Countdown choices in seconds; 0 = off (AMB-2701 rules 1 and 7). */
export const COUNTDOWN_OPTIONS = [0, 3, 5, 10] as const

/** Default rhythm (AMB-2505 rule 1): breaks on, 45 min interval, 5 min length. */
export const DEFAULT_BREAK_INTERVAL_MIN = 45
export const DEFAULT_BREAK_LENGTH_MIN = 5
export const DEFAULT_PLANNED_MINUTES = 25

/** Sessions under this many seconds get the short wrap-up (AMB-1600 rule 5). */
export const SHORT_WRAP_UP_SECONDS = 120

/** Presets per mode are capped (AMB-2705 rule 4). */
export const MAX_PRESETS_PER_MODE = 10

export interface SessionDraft {
  plannedMinutes: number
  sceneId?: string
  sceneName?: string
  taskId?: string
  taskLabel?: string
  /** Habit this session was started from (AMB-401 rule 5); the id, never a name. */
  habitId?: number
  /** Minutes between breaks; 0 = breaks off. */
  breakIntervalMin: number
  /** Fixed break length in minutes, or null for open ended. */
  breakLengthMin: number | null
  /** Countdown seconds before the session starts; 0 = off. */
  countdownSeconds: number
  /** Whether records (and notes) are kept (AMB-2700 rule 7). */
  keepRecords: boolean
  /**
   * Pause automatically on interruptions (AMB-2906). Undefined = on.
   * Never sticky across sessions unless chosen as a mode default.
   */
  autoPause?: boolean
  /**
   * Do not disturb for this session (AMB-3200): the app quiets its own banners
   * and chimes. Off by default, never sticky, ends with the session.
   */
  dnd?: boolean
  /**
   * Movement prompts on breaks (AMB-2502 rule 1). Off unless the user turns it on
   * for this session, and like `dnd` it is never sticky across sessions.
   */
  movementPrompts?: boolean
}

/** A saved preset: everything about the session except records (AMB-2705 rule 5). */
export interface SessionPreset {
  name: string
  plannedMinutes: number
  sceneId?: string
  sceneName?: string
  soundSummary?: string
  volumePct?: number
  breakIntervalMin: number
  breakLengthMin: number | null
  countdownSeconds: number
}

/** Validates a draft; returns refusal reasons (empty = valid). */
export function validateSessionDraft(draft: SessionDraft): string[] {
  const errors: string[] = []
  if (!Number.isInteger(draft.plannedMinutes) || draft.plannedMinutes < 1) {
    errors.push('plannedMinutes must be a positive integer')
  }
  if (!(BREAK_INTERVALS_MIN as readonly number[]).includes(draft.breakIntervalMin)) {
    errors.push(`breakIntervalMin must be one of ${BREAK_INTERVALS_MIN.join(', ')}`)
  }
  if (
    draft.breakLengthMin !== null &&
    !(BREAK_LENGTHS_MIN as readonly number[]).includes(draft.breakLengthMin)
  ) {
    errors.push(`breakLengthMin must be one of ${BREAK_LENGTHS_MIN.join(', ')} or null`)
  }
  if (!(COUNTDOWN_OPTIONS as readonly number[]).includes(draft.countdownSeconds)) {
    errors.push(`countdownSeconds must be one of ${COUNTDOWN_OPTIONS.join(', ')}`)
  }
  return errors
}

/** The honest default draft (AMB-2505 rule 1, AMB-2701 rule 1). */
export function defaultSessionDraft(): SessionDraft {
  return {
    plannedMinutes: DEFAULT_PLANNED_MINUTES,
    breakIntervalMin: DEFAULT_BREAK_INTERVAL_MIN,
    breakLengthMin: DEFAULT_BREAK_LENGTH_MIN,
    countdownSeconds: 0,
    keepRecords: true,
  }
}

/** Persisted machine state (AMB-2900). Holds timing only, never an interruption type. */
export interface FocusSessionSnapshot {
  savedAtMs: number
  phase: SessionPhase
  paused: boolean
  segments: TimerSegment[]
  runningSince: number
  breakStartedAt: number
  breakSecondsTotal: number
  breakCount: number
  /** null = no auto break (Infinity does not survive JSON). */
  nextBreakAtFocused: number | null
}

/** What a finished session produced, record included or discarded. */
export interface SessionOutcome {
  /** The record to persist, or null when records are off or too short. */
  record: FocusSessionRecord | null
  segments: readonly TimerSegment[]
  focusedSeconds: number
  breakSeconds: number
  breaks: number
  /** Under 2 minutes: the wrap-up shows no stats (AMB-1600 rule 5). */
  shortWrapUp: boolean
  /** True when nothing was recordable (records off or sub-minute). */
  discarded: boolean
}

/** Events tick() can surface, in the order they happened. */
export type SessionTickEvent =
  'countdown-finished' | 'break-started' | 'break-length-reached' | 'planned-length-reached'

export class FocusSession {
  private phaseValue: SessionPhase = 'draft'
  private segments: TimerSegment[] = []
  private runningSince = 0
  private countdownEndsAt = 0
  private breakStartedAt = 0
  private breakSecondsTotal = 0
  private breakCount = 0
  private nextBreakAtFocused = 0
  /** True while the current break is the one that follows the block rather than one it took. */
  private breakFollowsBlock = false
  private breakLengthAnnounced = false
  private plannedAnnounced = false
  /** Interruption pause (AMB-2901): running time is stopped, phase stays running. */
  private pausedValue = false

  constructor(
    readonly draft: SessionDraft,
    private readonly now: () => number,
  ) {
    const errors = validateSessionDraft(draft)
    if (errors.length > 0) throw new Error(`invalid session draft: ${errors.join('; ')}`)
  }

  get phase(): SessionPhase {
    return this.phaseValue
  }

  /** True while an interruption has the running timer paused (AMB-2901). */
  get paused(): boolean {
    return this.pausedValue
  }

  get breaks(): number {
    return this.breakCount
  }

  /** Seconds spent in finished plus the current break. */
  get breakSeconds(): number {
    const current = this.phaseValue === 'break' ? (this.now() - this.breakStartedAt) / 1000 : 0
    return Math.round(this.breakSecondsTotal + current)
  }

  /** Countdown seconds left, 0 when not counting down. */
  get countdownRemainingSeconds(): number {
    if (this.phaseValue !== 'countdown') return 0
    return Math.max(0, Math.ceil((this.countdownEndsAt - this.now()) / 1000))
  }

  /** Fixed-length break ran out and the user has not resumed yet. */
  get breakLengthReached(): boolean {
    return (
      this.phaseValue === 'break' &&
      this.draft.breakLengthMin !== null &&
      this.now() - this.breakStartedAt >= this.draft.breakLengthMin * 60_000
    )
  }

  /** Focused seconds so far: running segments only, never countdown or breaks. */
  focusedSeconds(): number {
    let ms = 0
    for (const seg of this.segments) ms += Date.parse(seg.endedAt) - Date.parse(seg.startedAt)
    if (this.phaseValue === 'running' && !this.pausedValue) ms += this.now() - this.runningSince
    return Math.round(ms / 1000)
  }

  /** AMB-2700 rule 6 / AMB-2701: start moves to countdown or straight to running. */
  start(): void {
    if (this.phaseValue !== 'draft') throw new Error('session already started')
    if (this.draft.countdownSeconds > 0) {
      this.phaseValue = 'countdown'
      this.countdownEndsAt = this.now() + this.draft.countdownSeconds * 1000
    } else {
      this.beginRunning()
    }
  }

  /** Any input during the countdown starts immediately (AMB-2701 rule 2). */
  skipCountdown(): void {
    if (this.phaseValue !== 'countdown') return
    this.beginRunning()
  }

  /** Leaving the screen during the countdown cancels; no session exists (rule 6). */
  cancelCountdown(): void {
    if (this.phaseValue !== 'countdown') return
    this.phaseValue = 'draft'
    this.countdownEndsAt = 0
  }

  private beginRunning(): void {
    this.phaseValue = 'running'
    this.runningSince = this.now()
    this.nextBreakAtFocused =
      this.draft.breakIntervalMin > 0 ? this.draft.breakIntervalMin * 60 : Number.POSITIVE_INFINITY
  }

  /**
   * Pauses the running timer for an interruption (AMB-2901 rule 2):
   * the open segment closes so the away time is never focus time.
   * During a break the break state is kept and nothing closes (the
   * break clock is shifted on recover(), AMB-2903 rules 1-2).
   */
  interrupt(): void {
    if (this.phaseValue !== 'running' || this.pausedValue) return
    this.closeSegment()
    this.pausedValue = true
  }

  /**
   * Ends an interruption. Running: the timer resumes now. Break: the
   * away time is removed from the break clock so it counts as away,
   * never as break time, and the break can never exceed its length
   * (AMB-2903 rules 2 and 7).
   */
  recover(awaySeconds: number): void {
    if (this.phaseValue === 'running' && this.pausedValue) {
      this.pausedValue = false
      this.runningSince = this.now()
    } else if (this.phaseValue === 'break') {
      this.breakStartedAt += awaySeconds * 1000
    }
  }

  /** Manual break (the session menu); auto-breaks come from tick(). */
  startBreak(): void {
    if (this.phaseValue !== 'running') return
    this.closeSegment()
    this.phaseValue = 'break'
    this.breakStartedAt = this.now()
    // A break that starts once the block's planned time is already spent is the break that follows
    // the block, not one the block took. It is not counted against the block's own summary: a
    // wrap-up saying "1 break, 5 min" on a block that never paused is a number that makes a learner
    // distrust every other number on the page.
    this.breakFollowsBlock = this.focusedSeconds() >= this.draft.plannedMinutes * 60
    if (!this.breakFollowsBlock) this.breakCount += 1
    this.breakLengthAnnounced = false
  }

  /** Resume from a break: exact timer position is kept by construction. */
  resumeFromBreak(): void {
    if (this.phaseValue !== 'break') return
    if (!this.breakFollowsBlock) this.breakSecondsTotal += (this.now() - this.breakStartedAt) / 1000
    this.breakFollowsBlock = false
    this.phaseValue = 'running'
    this.runningSince = this.now()
    if (this.draft.breakIntervalMin > 0) {
      this.nextBreakAtFocused = this.focusedSeconds() + this.draft.breakIntervalMin * 60
    }
  }

  private closeSegment(): void {
    this.segments.push({
      startedAt: new Date(this.runningSince).toISOString(),
      endedAt: new Date(this.now()).toISOString(),
    })
  }

  /**
   * Advances time-driven transitions. Returns what happened so the UI
   * can announce it (live regions, break scene, wrap-up). Call on a
   * timer and after every action.
   */
  tick(): SessionTickEvent[] {
    const events: SessionTickEvent[] = []
    if (this.phaseValue === 'countdown' && this.now() >= this.countdownEndsAt) {
      this.beginRunning()
      events.push('countdown-finished')
    }
    if (
      this.phaseValue === 'running' &&
      !this.pausedValue &&
      this.focusedSeconds() >= this.nextBreakAtFocused &&
      this.draft.breakIntervalMin > 0
    ) {
      // AMB-2504 rule 2: a break due inside the last two minutes of the planned length is
      // skipped, so the session does not break for a minute and then end.
      const secondsUntilPlannedEnd = this.draft.plannedMinutes * 60 - this.focusedSeconds()
      if (dueWithinBoundary({ secondsUntilPlannedEnd }).takeBreak) {
        this.startBreak()
        events.push('break-started')
      }
    }
    if (this.phaseValue === 'break' && this.breakLengthReached && !this.breakLengthAnnounced) {
      this.breakLengthAnnounced = true
      events.push('break-length-reached')
    }
    if (
      this.phaseValue === 'running' &&
      !this.plannedAnnounced &&
      this.focusedSeconds() >= this.draft.plannedMinutes * 60
    ) {
      this.plannedAnnounced = true
      events.push('planned-length-reached')
    }
    return events
  }

  /** Ends the session and produces the outcome; idempotent. */
  end(input: {
    id: string
    localDate: string
    rating?: number
    roomId?: string
    noteId?: string
    interruptions?: SessionInterruptionStats
    restored?: boolean
  }): SessionOutcome {
    if (this.phaseValue === 'ended') throw new Error('session already ended')
    if (this.phaseValue === 'running' && !this.pausedValue) this.closeSegment()
    if (this.phaseValue === 'break' && !this.breakFollowsBlock) {
      this.breakSecondsTotal += (this.now() - this.breakStartedAt) / 1000
    }
    this.phaseValue = 'ended'
    const focusedSeconds = this.focusedSeconds()
    const record = this.draft.keepRecords
      ? buildSessionRecord({
          id: input.id,
          segments: this.segments,
          plannedMinutes: this.draft.plannedMinutes,
          breaks: this.breakCount,
          breakSeconds: this.breakSecondsTotal,
          localDate: input.localDate,
          taskId: this.draft.taskId,
          taskLabel: this.draft.taskLabel,
          habitId: this.draft.habitId,
          rating: input.rating,
          roomId: input.roomId,
          noteId: input.noteId,
          interruptions: input.interruptions,
          restored: input.restored,
          sceneName: this.draft.sceneName,
          // Automatic pause off: the record says so as a plain note (AMB-2906 rule 7).
          interruptionsUntracked: this.draft.autoPause === false,
        })
      : null
    return {
      record,
      segments: this.segments,
      focusedSeconds,
      breakSeconds: Math.round(this.breakSecondsTotal),
      breaks: this.breakCount,
      shortWrapUp: focusedSeconds < SHORT_WRAP_UP_SECONDS,
      discarded: record === null,
    }
  }

  /** Persistable state (AMB-2900 rule 1); the web layer writes it every 15 s. */
  snapshot(): FocusSessionSnapshot {
    return {
      savedAtMs: this.now(),
      phase: this.phaseValue,
      paused: this.pausedValue,
      segments: [...this.segments],
      runningSince: this.runningSince,
      breakStartedAt: this.breakStartedAt,
      breakSecondsTotal: this.breakSecondsTotal,
      breakCount: this.breakCount,
      nextBreakAtFocused: Number.isFinite(this.nextBreakAtFocused) ? this.nextBreakAtFocused : null,
    }
  }

  /** Rebuilds a machine from a snapshot (AMB-2900 rule 2); the gap is the caller's to record. */
  static restore(draft: SessionDraft, snap: FocusSessionSnapshot, now: () => number): FocusSession {
    const s = new FocusSession(draft, now)
    s.phaseValue = snap.phase
    s.pausedValue = snap.paused
    s.segments = [...snap.segments]
    s.runningSince = snap.runningSince
    s.breakStartedAt = snap.breakStartedAt
    s.breakSecondsTotal = snap.breakSecondsTotal
    s.breakCount = snap.breakCount
    s.nextBreakAtFocused = snap.nextBreakAtFocused ?? Number.POSITIVE_INFINITY
    return s
  }

  /**
   * Discards the session (AMB-2706): no record, no note, no planner
   * change, nothing counted anywhere. One action; the confirmation below
   * 2 minutes is the UI's concern (rule 1).
   */
  discard(): void {
    this.segments = []
    this.breakSecondsTotal = 0
    this.breakCount = 0
    this.phaseValue = 'ended'
  }
}

/**
 * Adds a preset to a mode's list, enforcing the cap (AMB-2705 rule 4).
 * Returns the new list, or null when the cap is reached and nothing was
 * added.
 */
export function addPreset(
  presets: readonly SessionPreset[],
  preset: SessionPreset,
): SessionPreset[] | null {
  if (presets.length >= MAX_PRESETS_PER_MODE) return null
  return [...presets, preset]
}

/**
 * Builds a repeat draft from last-used settings (AMB-2705 rule 1). The
 * subject is never copied (rule 3); record-keeping always comes from the
 * current default, not the preset (rule 5).
 */
export function repeatDraft(lastUsed: SessionDraft | null): SessionDraft {
  if (!lastUsed) return defaultSessionDraft()
  const { taskId: _dropId, taskLabel: _dropLabel, habitId: _dropHabit, ...rest } = lastUsed
  return { ...rest }
}

/** The wrap-up summary object (AMB-1600 rule 1). */
export interface WrapUpSummary {
  focusedSeconds: number
  breakSeconds: number
  breaks: number
  plannedMinutes: number
  taskLabel?: string
  sceneName?: string
  /** Today's total focus time including this session. */
  todayTotalSeconds: number
  shortVersion: boolean
}

export function buildWrapUpSummary(
  outcome: SessionOutcome,
  draft: SessionDraft,
  todayFocusedSecondsBefore: number,
): WrapUpSummary {
  return {
    focusedSeconds: outcome.focusedSeconds,
    breakSeconds: outcome.breakSeconds,
    breaks: outcome.breaks,
    plannedMinutes: draft.plannedMinutes,
    taskLabel: draft.taskLabel,
    sceneName: draft.sceneName,
    todayTotalSeconds: todayFocusedSecondsBefore + outcome.focusedSeconds,
    shortVersion: outcome.shortWrapUp,
  }
}
