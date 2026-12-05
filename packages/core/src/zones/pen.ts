/**
 * Regions on tablets and pen (ZNE-007 rules 1 to 3): handle size, snap to grid and palm rejection.
 *
 * The screen reports what the pointer did; the rules here decide. Nothing reads the DOM. Undo (rule 4) is the
 * existing Escape and delete-then-undo path of the region editor, not repeated here.
 */
import { clampRect } from './mark'
import type { RegionRect } from './types'

export type PenPointerKind = 'pen' | 'touch' | 'mouse'

/** ZNE-007 rule 1: the reader picks how big the corner handle is. */
export type HandleSize = 'normal' | 'large'
export const HANDLE_SIZES: readonly HandleSize[] = ['normal', 'large']

/** ZNE-007 rule 2: the grid is off, or a step in page fractions. */
export type GridChoice = 'off' | 'fine' | 'medium' | 'coarse'
export const GRID_CHOICES: readonly GridChoice[] = ['off', 'fine', 'medium', 'coarse']
const GRID_STEP: Record<Exclude<GridChoice, 'off'>, number> = {
  fine: 0.01,
  medium: 0.025,
  coarse: 0.05,
}

export interface RegionPenPrefs {
  handle: HandleSize
  grid: GridChoice
  /** ZNE-007 rule 3: while a pen is working, a resting hand does nothing. */
  palm: boolean
}

export const REGION_PEN_DEFAULT: RegionPenPrefs = { handle: 'normal', grid: 'off', palm: true }

export function isHandleSize(v: unknown): v is HandleSize {
  return v === 'normal' || v === 'large'
}
export function isGridChoice(v: unknown): v is GridChoice {
  return typeof v === 'string' && (GRID_CHOICES as readonly string[]).includes(v)
}

/**
 * The corner handle's width and height in CSS pixels. A fingertip needs more than a mouse; a pen sits between.
 * `large` is half again as big, and never below the 44 px touch target for a finger.
 */
export function handleDiameter(kind: PenPointerKind, size: HandleSize): number {
  const base = kind === 'touch' ? 44 : kind === 'pen' ? 32 : 24
  return size === 'large' ? Math.max(44, Math.round(base * 1.5)) : base
}

/** The grid step in page fractions, or null when the grid is off. */
export function gridStep(grid: GridChoice): number | null {
  return grid === 'off' ? null : GRID_STEP[grid]
}

/** A value moved to the nearest grid line, kept inside 0 to 1. Grid off returns it unchanged. */
export function snapValue(v: number, grid: GridChoice): number {
  const step = gridStep(grid)
  const held = Math.min(1, Math.max(0, v))
  if (step === null) return held
  return Math.min(1, Math.round(held / step) * step)
}

/** A drawn rectangle with every edge on a grid line. A rectangle that would collapse keeps one step of size. */
export function snapRect(rect: RegionRect, grid: GridChoice): RegionRect {
  const step = gridStep(grid)
  if (step === null) return rect
  const x0 = snapValue(rect.x, grid)
  const y0 = snapValue(rect.y, grid)
  let x1 = snapValue(rect.x + rect.w, grid)
  let y1 = snapValue(rect.y + rect.h, grid)
  if (x1 <= x0) x1 = Math.min(1, x0 + step)
  if (y1 <= y0) y1 = Math.min(1, y0 + step)
  return clampRect({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 })
}

/** How long after the pen last touched the page a finger is still taken for a palm. */
export const PALM_WINDOW_MS = 1200
/** A touch wider than this many CSS pixels is a palm, not a fingertip. */
export const PALM_CONTACT_PX = 40

export interface PalmState {
  penDown: boolean
  lastPenAt: number | null
}
export const PALM_IDLE: PalmState = { penDown: false, lastPenAt: null }

export interface PointerSample {
  kind: PenPointerKind
  type: 'down' | 'move' | 'up'
  at: number
  /** Contact size in CSS pixels when the device reports it, otherwise 0. */
  contact: number
}

/** The guard after one event: a pen event starts or ends the window in which touches are refused. */
export function notePointer(state: PalmState, s: PointerSample): PalmState {
  if (s.kind !== 'pen') return state
  return { penDown: s.type !== 'up', lastPenAt: s.at }
}

/** True when this touch should be ignored. A pen and a mouse are never refused. Off means nothing is refused. */
export function rejectsPalm(state: PalmState, s: PointerSample, enabled: boolean): boolean {
  if (!enabled || s.kind !== 'touch') return false
  if (s.contact > PALM_CONTACT_PX) return true
  if (state.penDown) return true
  return state.lastPenAt !== null && s.at - state.lastPenAt < PALM_WINDOW_MS
}
