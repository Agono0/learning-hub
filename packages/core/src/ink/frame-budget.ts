/**
 * The frame budget for drawing (spec 18/20 IRQ-001).
 *
 * The pad draws a stroke's raw points as the pointer reports them and refines the shape after the
 * stroke ends (rules 1 and 2). This module is the part of that loop that can be decided without a
 * canvas: the budget in milliseconds, the accounting that counts a dropped frame instead of showing
 * it (rule 5), and the ladder that lowers refinement before it lowers the number of samples the pad
 * draws (rule 6, BTH-003 rule 3).
 *
 * Nothing here measures a real frame. `observeFrame` is fed the duration the pad measured, so the
 * same rules run in a test against a made up clock, the shape `ambient/budget.ts` uses for overlays.
 * Latency from sample to drawn pixel and the diagnostics screen are IRQ-008's; this module keeps the
 * counter that screen would read and shows it to nobody.
 *
 * What is not here, and why: whether a 2000 stroke page draws as fast as an empty one (rule 3) is a
 * measurement of the pad's render loop, which this slice does not own; the accounting below is per
 * frame, so it cannot stand in for that measurement. Viewport culling and tiles are IRQ-007.
 */

import { simplifyStroke, type InkPoint } from './index'

/** Rule 1: one frame per pointer sample, and this is the frame the drawing is measured against. */
export const FRAME_BUDGET_MS = 16

/**
 * Rule 6, the ladder in order: refinement quality goes first, the samples a pen produces last.
 * The pad reads the level; it never invents a level of its own.
 */
export const REFINEMENT_LADDER = ['full', 'light', 'off'] as const

export type RefinementLevel = (typeof REFINEMENT_LADDER)[number]

/** How far a refinement pass may pull a point, in page units, at each level. Off keeps the raw points. */
export const REFINE_EPSILON: Record<RefinementLevel, number> = {
  full: 0.35,
  light: 0.9,
  off: 0,
}

/** Rule 6: the window a downgrade is earned over, so one slow frame changes nothing. */
export const DOWNGRADE_WINDOW_FRAMES = 40

/** Rule 6: the share of that window that has to be dropped frames before a step down. */
export const DOWNGRADE_DROP_SHARE = 0.25

/** BTH-003 rule 5: clean frames in a row before the next step back up, so recovery is gradual. */
export const RECOVERY_FRAMES = 120

export interface FrameBudgetState {
  /** Rule 6: how much refinement the pad may spend on the next stroke. */
  level: RefinementLevel
  /** Frames drawn since the page opened. */
  frames: number
  /** Rule 5: dropped frames, kept in memory, counted per page and shown only in diagnostics. */
  droppedFrames: number
  /** Rule 6: samples the pad threw away, which is only reachable at the bottom of the ladder. */
  droppedSamples: number
  /** Frames in the current downgrade window. */
  windowFrames: number
  /** Dropped frames in the current window. */
  windowDropped: number
  /** BTH-003 rule 5: clean frames since the last step up. */
  cleanRun: number
}

export function initialFrameBudget(level: RefinementLevel = 'full'): FrameBudgetState {
  return {
    level,
    frames: 0,
    droppedFrames: 0,
    droppedSamples: 0,
    windowFrames: 0,
    windowDropped: 0,
    cleanRun: 0,
  }
}

export interface FrameReading {
  state: FrameBudgetState
  /** True when this frame took longer than the budget. */
  dropped: boolean
  /** Set on the frame that changed the level, so the pad can rebuild its path cache once. */
  changed: 'down' | 'up' | null
}

function stepDown(level: RefinementLevel): RefinementLevel {
  const at = REFINEMENT_LADDER.indexOf(level)
  return REFINEMENT_LADDER[Math.min(REFINEMENT_LADDER.length - 1, at + 1)]!
}

function stepUp(level: RefinementLevel): RefinementLevel {
  const at = REFINEMENT_LADDER.indexOf(level)
  return REFINEMENT_LADDER[Math.max(0, at - 1)]!
}

/**
 * Rules 5 and 6: record one drawn frame. A frame over the budget is a dropped frame, never a message
 * on screen. A sustained run of them lowers refinement; only when there is no refinement left to
 * lower does the pad drop samples, and it counts those separately so the two are never confused.
 */
export function observeFrame(state: FrameBudgetState, frameMs: number): FrameReading {
  if (!Number.isFinite(frameMs) || frameMs < 0) return { state, dropped: false, changed: null }
  const dropped = frameMs > FRAME_BUDGET_MS
  const windowFrames = state.windowFrames + 1
  const windowDropped = state.windowDropped + (dropped ? 1 : 0)
  const base: FrameBudgetState = {
    ...state,
    frames: state.frames + 1,
    droppedFrames: state.droppedFrames + (dropped ? 1 : 0),
    windowFrames,
    windowDropped,
    cleanRun: dropped ? 0 : state.cleanRun + 1,
  }

  const sustained = windowFrames >= DOWNGRADE_WINDOW_FRAMES
  if (sustained && windowDropped / windowFrames >= DOWNGRADE_DROP_SHARE) {
    if (base.level !== 'off') {
      return {
        state: {
          ...base,
          level: stepDown(base.level),
          windowFrames: 0,
          windowDropped: 0,
          cleanRun: 0,
        },
        dropped,
        changed: 'down',
      }
    }
    // The bottom of the ladder: the only place samples are dropped, and they are counted as samples.
    return {
      state: {
        ...base,
        droppedSamples: base.droppedSamples + windowDropped,
        windowFrames: 0,
        windowDropped: 0,
        cleanRun: 0,
      },
      dropped,
      changed: null,
    }
  }

  if (!dropped && base.cleanRun >= RECOVERY_FRAMES && base.level !== 'full') {
    return {
      state: { ...base, level: stepUp(base.level), cleanRun: 0, windowFrames: 0, windowDropped: 0 },
      dropped,
      changed: 'up',
    }
  }

  return { state: base, dropped, changed: null }
}

/** Rule 5: the count is per page, so a page turn starts a fresh one and keeps the level it earned. */
export function resetForPage(state: FrameBudgetState): FrameBudgetState {
  return initialFrameBudget(state.level)
}

export type PointerSource = 'pen' | 'finger'

export interface StrokeCapture {
  /**
   * Points exactly as the pointer reported them. Rule 1: nothing rewrites this while the stroke is
   * open, so what the user sees under the pen is what was drawn.
   */
  points: InkPoint[]
  /** Rule 7: pen and finger take the same path; this is recorded, never branched on. */
  source: PointerSource | null
  open: boolean
}

export function beginStroke(source: PointerSource): StrokeCapture {
  return { points: [], source, open: true }
}

/**
 * Rule 1: append one sample. The stroke is drawn from the raw points and nothing is refined here.
 * Rule 7: a finger sample and a pen sample go through this same function.
 */
export function addSample(capture: StrokeCapture, point: InkPoint): StrokeCapture {
  if (!capture.open) return capture
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return capture
  return { ...capture, points: [...capture.points, point] }
}

/** Rule 4: the one question the save path asks. False for the whole life of a stroke. */
export function mayPersist(capture: StrokeCapture): boolean {
  return !capture.open
}

export interface StrokeEnd {
  capture: StrokeCapture
  /** Rule 2: the refined shape, produced now and never while drawing. Null when nothing is left to do. */
  refined: InkPoint[] | null
}

/**
 * Rule 2: close the stroke and refine it once. The refined points are what gets stored, so another
 * device draws the same shape (IRQ-002 rule 3); at `off` the raw points are kept untouched.
 */
export function endStroke(capture: StrokeCapture, level: RefinementLevel): StrokeEnd {
  const closed: StrokeCapture = { ...capture, open: false }
  if (closed.points.length < 3 || level === 'off') return { capture: closed, refined: null }
  const epsilon = REFINE_EPSILON[level]
  const refined = simplifyStroke(closed.points, epsilon)
  // A pass that removed nothing is not a new shape.
  return { capture: closed, refined: refined.length < closed.points.length ? refined : null }
}

/** Rule 6: the level in force, for the pad to size its refinement pass. */
export function refinementLevel(state: FrameBudgetState): RefinementLevel {
  return state.level
}
