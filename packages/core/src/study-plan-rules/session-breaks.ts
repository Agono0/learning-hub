/**
 * Learning HUB: break rules inside a study session and the overcommitted day
 * dialog (PLN-131, PLN-111). A break never starts while a card is being
 * answered, a work interval cannot be skipped, and nothing is decided
 * silently when a day is full.
 */

export interface BreakPreset {
  workMin: number
  breakMin: number
  longBreakMin: number
  /** Intervals before a long break replaces the short one. Default 4. */
  longEvery: number
}

export const DEFAULT_PRESET: BreakPreset = {
  workMin: 25,
  breakMin: 5,
  longBreakMin: 15,
  longEvery: 4,
}

export function normalizePreset(raw: Partial<BreakPreset> | null | undefined): BreakPreset {
  const pick = (v: unknown, d: number, lo: number, hi: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : d
  return {
    workMin: pick(raw?.workMin, DEFAULT_PRESET.workMin, 1, 180),
    breakMin: pick(raw?.breakMin, DEFAULT_PRESET.breakMin, 1, 60),
    longBreakMin: pick(raw?.longBreakMin, DEFAULT_PRESET.longBreakMin, 1, 120),
    longEvery: pick(raw?.longEvery, DEFAULT_PRESET.longEvery, 2, 12),
  }
}

/** The break after the n-th completed work interval (1-based). */
export function breakAfter(
  interval: number,
  p: BreakPreset,
): { kind: 'short' | 'long'; minutes: number } {
  return interval > 0 && interval % p.longEvery === 0
    ? { kind: 'long', minutes: p.longBreakMin }
    : { kind: 'short', minutes: p.breakMin }
}

export type SessionPhase = 'work' | 'break'

export interface PhaseState {
  phase: SessionPhase
  /** A card is on screen and not yet graded. */
  answeringCard: boolean
  /** The work interval has run its length. */
  intervalElapsed: boolean
}

/** A break waits for the card to be graded. */
export function breakMayStart(s: PhaseState): boolean {
  return s.phase === 'work' && s.intervalElapsed && !s.answeringCard
}

export interface SessionCounters {
  completedIntervals: number
  skippedBreaks: number
}

/** Skipping a break is allowed and recorded. Skipping a work interval is not offered. */
export function skipBreak(c: SessionCounters): SessionCounters {
  return { ...c, skippedBreaks: c.skippedBreaks + 1 }
}

export const canSkipWorkInterval = false

/** Leaving during a break keeps the count. Leaving mid-interval asks keep or discard. */
export function onLeave(
  phase: SessionPhase,
): { keepCount: true } | { ask: 'keep-or-discard-interval' } {
  return phase === 'break' ? { keepCount: true } : { ask: 'keep-or-discard-interval' }
}

/** Breaks never count toward study time. */
export function studyMinutes(
  segments: readonly { phase: SessionPhase; minutes: number }[],
): number {
  return segments.filter((s) => s.phase === 'work').reduce((n, s) => n + Math.max(0, s.minutes), 0)
}

export const LOOKAHEAD_DAYS = 31

export interface DayLoad {
  day: string
  /** Minutes still free inside study hours. */
  freeMinutes: number
}

export type OvercommitChoice = 'defer' | 'schedule-anyway'

export interface OvercommitOffer {
  nextDayWithRoom: string | null
  choices: OvercommitChoice[]
  /** Never chosen for the person. */
  silent: false
}

/** Searches up to 31 days ahead for a day with room. Both choices are always offered. */
export function overcommitOffer(days: readonly DayLoad[], needMinutes: number): OvercommitOffer {
  const hit = days.slice(0, LOOKAHEAD_DAYS).find((d) => d.freeMinutes >= needMinutes)
  return { nextDayWithRoom: hit?.day ?? null, choices: ['defer', 'schedule-anyway'], silent: false }
}

/** Defer moves the task to tomorrow with no block. Scheduling anyway marks the block outside hours. */
export function applyOvercommit(choice: OvercommitChoice): {
  block: boolean
  outsideHours: boolean
  moveToTomorrow: boolean
} {
  return choice === 'defer'
    ? { block: false, outsideHours: false, moveToTomorrow: true }
    : { block: true, outsideHours: true, moveToTomorrow: false }
}
