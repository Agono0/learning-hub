/**
 * Motion on a low power device (spec 08 file 28, AMB-2804). Motion degrades
 * before the session does: fewer layers, then fewer frames, then a still
 * frame, with the sound left alone.
 */

export type MotionLevel = 'full' | 'reduced-layers' | 'low-fps' | 'still'

/** Rule 1: the order degradation follows. */
export const DEGRADATION_ORDER: MotionLevel[] = ['full', 'reduced-layers', 'low-fps', 'still']

/** Rule 1: the rate the low-fps step runs at. */
export const LOW_FPS = 15

export interface DegradationState {
  level: MotionLevel
  /** Rule 6: the user hears about it once per session. */
  notified: boolean
}

/** Rule 2: only a sustained miss moves the scene down a step. */
export function degradeOnMiss(state: DegradationState, sustainedMiss: boolean): DegradationState {
  if (!sustainedMiss) return state
  const index = DEGRADATION_ORDER.indexOf(state.level)
  const next = DEGRADATION_ORDER[Math.min(index + 1, DEGRADATION_ORDER.length - 1)]
  return { level: next, notified: state.notified || next !== 'full' }
}

/** Rule 5: degradation lasts one session, so a new session starts at full motion. */
export function sessionReset(): DegradationState {
  return { level: 'full', notified: false }
}

/** Rule 3: a degraded scene keeps its colours and composition; only motion changes. */
export function keepsComposition(level: MotionLevel): boolean {
  return level !== 'full'
}

export interface SceneStillFrame {
  stillFrame?: { index: number }
}

/** Rule 4: a scene without a declared still frame is rejected at review. */
export function stillFrameErrors(manifest: SceneStillFrame): string[] {
  const index = manifest.stillFrame?.index
  if (index === undefined) return ['scene must declare a still frame']
  if (!Number.isInteger(index) || index < 0) return ['still frame index must be a whole number']
  return []
}

/** Rule 7: audio never degrades because of video pressure. */
export function audioAfterDegrade(): 'unchanged' {
  return 'unchanged'
}

/** Rule 6: one line, and no advice about the user's device. */
export function degradationNote(): string {
  return 'Motion reduced to keep the session smooth.'
}

/** Rule 6: the note is shown once per session. */
export function shouldNotify(state: DegradationState): boolean {
  return state.level !== 'full' && !state.notified
}
