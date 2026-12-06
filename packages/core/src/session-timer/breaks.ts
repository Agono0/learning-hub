/**
 * Break rules inside a study session (PLN-131).
 *
 * A pure state machine. It holds no timer of its own: the caller feeds it
 * elapsed milliseconds (`tick`) and events, and it returns the next state.
 * That keeps it testable with plain numbers and keeps "no server call per
 * tick" true, because nothing here does I/O.
 *
 * Rules implemented, numbered as in the spec:
 *  1. Defaults are 25 min work and 5 min break, both editable.
 *  2. A break never starts while a card is being answered. When the work
 *     interval runs out mid-card it waits (`breakDue`) until the card is graded.
 *  3. A long break replaces the short one every `longBreakEvery` intervals
 *     (proposal, default 4).
 *  4. A break may be skipped and the skip is counted. A work interval cannot
 *     be skipped: no such event exists.
 *  5. Leaving during a break keeps the interval count. Leaving during work
 *     reports the open interval so the UI can ask keep or discard.
 *  6. Break time is never added to `workMs`, the only figure time tracking reads.
 *  7. A background pause is reported as the paused phase so the UI can name it.
 */

export interface BreakSettings {
  /** Work interval length in minutes. */
  workMinutes: number
  /** Short break length in minutes. */
  breakMinutes: number
  /** Long break length in minutes. */
  longBreakMinutes: number
  /** A long break replaces the short one after this many completed intervals. */
  longBreakEvery: number
}

export const DEFAULT_BREAK_SETTINGS: BreakSettings = {
  workMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
  longBreakEvery: 4,
}

export const BREAK_LIMITS = {
  minWork: 1,
  maxWork: 180,
  minBreak: 1,
  maxBreak: 60,
  minEvery: 2,
  maxEvery: 12,
} as const

export type TimerPhase = 'work' | 'break'

export interface TimerState {
  settings: BreakSettings
  phase: TimerPhase
  /** Whether this break is the long one. Only meaningful in the break phase. */
  longBreak: boolean
  /** Milliseconds spent in the current phase. */
  phaseMs: number
  /** Work intervals completed so far, kept across breaks and leaving. */
  intervalCount: number
  /** Breaks the user skipped. */
  skippedBreaks: number
  /** Work time only. Break time is never added (rule 6). */
  workMs: number
  /** A card is on screen and not yet graded (rule 2). */
  cardOpen: boolean
  /** Work interval ran out while a card was open: the break waits for grading. */
  breakDue: boolean
  /** Set while the app is backgrounded; carries the phase that was paused (rule 7). */
  pausedPhase: TimerPhase | null
}

export type TimerEvent =
  | { type: 'tick'; ms: number }
  | { type: 'card-opened' }
  | { type: 'card-graded' }
  | { type: 'skip-break' }
  | { type: 'background' }
  | { type: 'foreground' }

/** What a transition tells the caller. The caller emits `session.interval-completed` for `interval-completed`. */
export type TimerSignal = 'interval-completed' | 'break-started' | 'break-ended' | 'break-skipped'

export interface TimerStep {
  state: TimerState
  signals: TimerSignal[]
}

/** Clamp the user's numbers into range and make the long break at least as long as the short one. */
export function normalizeSettings(input: Partial<BreakSettings>): BreakSettings {
  const d = DEFAULT_BREAK_SETTINGS
  const int = (v: number | undefined, fallback: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, Number.isFinite(v) ? Math.round(v as number) : fallback))
  const breakMinutes = int(
    input.breakMinutes,
    d.breakMinutes,
    BREAK_LIMITS.minBreak,
    BREAK_LIMITS.maxBreak,
  )
  return {
    workMinutes: int(input.workMinutes, d.workMinutes, BREAK_LIMITS.minWork, BREAK_LIMITS.maxWork),
    breakMinutes,
    longBreakMinutes: Math.max(
      breakMinutes,
      int(input.longBreakMinutes, d.longBreakMinutes, BREAK_LIMITS.minBreak, BREAK_LIMITS.maxBreak),
    ),
    longBreakEvery: int(
      input.longBreakEvery,
      d.longBreakEvery,
      BREAK_LIMITS.minEvery,
      BREAK_LIMITS.maxEvery,
    ),
  }
}

export function initialTimer(settings: Partial<BreakSettings> = {}, intervalCount = 0): TimerState {
  return {
    settings: normalizeSettings(settings),
    phase: 'work',
    longBreak: false,
    phaseMs: 0,
    intervalCount,
    skippedBreaks: 0,
    workMs: 0,
    cardOpen: false,
    breakDue: false,
    pausedPhase: null,
  }
}

const MIN = 60_000

/** Length of the current phase in ms. */
export function phaseLengthMs(s: TimerState): number {
  if (s.phase === 'work') return s.settings.workMinutes * MIN
  return (s.longBreak ? s.settings.longBreakMinutes : s.settings.breakMinutes) * MIN
}

/**
 * The most a lost timer may be fast-forwarded: one work interval plus the break that follows it.
 * Past that, the elapsed time is not work anyone did, it is time the page was closed, and crediting
 * it would put invented minutes into the day's total (and into anything that reads that total).
 */
export function resumeCapMs(settings: Partial<BreakSettings> = {}): number {
  const s = normalizeSettings(settings)
  return (s.workMinutes + s.breakMinutes) * MIN
}

export interface ResumeSeed {
  /** True when the session was open for no more than one interval plus one break. */
  resumable: boolean
  /** Where to continue from, or null when the elapsed time is past the cap. */
  state: TimerState | null
  /** The elapsed time that was offered, clamped at zero. */
  elapsedMs: number
  /** The cap it was compared against. */
  capMs: number
}

/**
 * Rebuild the timer for a session that is still open on the server (a refresh, a closed tab).
 *
 * The elapsed time is seeded, not replayed: inside the work interval the timer continues in `work`
 * with that much work counted; past it, the interval is counted once and the timer continues in the
 * break that follows, which is what the state machine would have produced had it been running.
 * Beyond `resumeCapMs` nothing is seeded, because the honest answer is that this session has no
 * trustworthy duration, and the caller is expected to ask the person what to do with it.
 */
export function resumeStudyTimer(
  settings: Partial<BreakSettings> = {},
  elapsedMs: number,
): ResumeSeed {
  const state = initialTimer(settings)
  const capMs = resumeCapMs(state.settings)
  const elapsed = Math.max(0, Math.round(Number.isFinite(elapsedMs) ? elapsedMs : 0))
  if (elapsed > capMs) return { resumable: false, state: null, elapsedMs: elapsed, capMs }
  const workMs = state.settings.workMinutes * MIN
  if (elapsed <= workMs) {
    return {
      resumable: true,
      state: { ...state, phaseMs: elapsed, workMs: elapsed },
      elapsedMs: elapsed,
      capMs,
    }
  }
  // The interval ran out while the timer was lost: count it once, then continue in its break.
  const intervalCount = state.intervalCount + 1
  return {
    resumable: true,
    state: {
      ...state,
      phase: 'break',
      longBreak: intervalCount % state.settings.longBreakEvery === 0,
      phaseMs: elapsed - workMs,
      workMs,
      intervalCount,
    },
    elapsedMs: elapsed,
    capMs,
  }
}

/** Milliseconds left in the current phase, never negative. */
export function remainingMs(s: TimerState): number {
  return Math.max(0, phaseLengthMs(s) - s.phaseMs)
}

/** Start the break that follows the interval just completed. */
function startBreak(s: TimerState, signals: TimerSignal[]): TimerState {
  signals.push('break-started')
  return {
    ...s,
    phase: 'break',
    longBreak: s.intervalCount % s.settings.longBreakEvery === 0,
    phaseMs: 0,
    breakDue: false,
  }
}

/** Finish the work interval: count it, then break unless a card is open (rule 2). */
function finishWork(s: TimerState, signals: TimerSignal[]): TimerState {
  signals.push('interval-completed')
  const counted: TimerState = { ...s, intervalCount: s.intervalCount + 1, phaseMs: 0 }
  if (counted.cardOpen) return { ...counted, breakDue: true }
  return startBreak(counted, signals)
}

export function stepTimer(s: TimerState, event: TimerEvent): TimerStep {
  const signals: TimerSignal[] = []
  // While backgrounded only foreground does anything (rule 7).
  if (s.pausedPhase) {
    if (event.type !== 'foreground') return { state: s, signals }
    return { state: { ...s, pausedPhase: null }, signals }
  }
  switch (event.type) {
    case 'tick': {
      const ms = Math.max(0, event.ms)
      if (s.phase === 'work') {
        // A waiting break keeps the learner on the card: stop counting work.
        if (s.breakDue) return { state: s, signals }
        const room = Math.max(0, phaseLengthMs(s) - s.phaseMs)
        const used = Math.min(ms, room)
        const next = { ...s, phaseMs: s.phaseMs + used, workMs: s.workMs + used }
        return next.phaseMs >= phaseLengthMs(next)
          ? { state: finishWork(next, signals), signals }
          : { state: next, signals }
      }
      const next = { ...s, phaseMs: s.phaseMs + ms }
      if (next.phaseMs >= phaseLengthMs(next)) {
        signals.push('break-ended')
        return { state: { ...next, phase: 'work', longBreak: false, phaseMs: 0 }, signals }
      }
      return { state: next, signals }
    }
    case 'card-opened':
      return { state: { ...s, cardOpen: true }, signals }
    case 'card-graded': {
      const graded = { ...s, cardOpen: false }
      // The interval ended mid-card; the break starts now that the card is graded.
      if (graded.breakDue) return { state: startBreak(graded, signals), signals }
      return { state: graded, signals }
    }
    case 'skip-break': {
      if (s.phase !== 'break') return { state: s, signals }
      signals.push('break-skipped')
      return {
        state: {
          ...s,
          phase: 'work',
          longBreak: false,
          phaseMs: 0,
          skippedBreaks: s.skippedBreaks + 1,
        },
        signals,
      }
    }
    case 'background':
      return { state: { ...s, pausedPhase: s.phase }, signals }
    case 'foreground':
      return { state: s, signals }
  }
}

/** What leaving the session means for the interval in progress (rule 5). */
export function leaveOutcome(s: TimerState): {
  keepCount: number
  openWorkMs: number
  askKeepOrDiscard: boolean
} {
  const inWork = s.phase === 'work' && s.phaseMs > 0
  return {
    keepCount: s.intervalCount,
    openWorkMs: inWork ? s.phaseMs : 0,
    askKeepOrDiscard: inWork,
  }
}

/** Short block with this many minutes left: a break longer than a fifth of the work is noise (PLN-132 rule 3). */
export function breaksSuppressedFor(workMinutes: number, breakMinutes: number): boolean {
  return breakMinutes > workMinutes / 5
}
