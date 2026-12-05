/**
 * Rebuilding a lost audio context (AMB-2002).
 *
 * A browser may suspend or close the audio context, and the soundscape has to
 * come back without the session timer noticing. The rebuild restores the same
 * soundscape, gains and loop positions; the loop position is approximate
 * within two seconds, which is fine for ambient audio and is stated here
 * rather than left implicit (rule 3).
 */

/** A lost context is detected and rebuilt inside this window (rule 1). */
export const DETECT_WITHIN_MS = 1_000
/** Loop positions are restored within this tolerance (rule 3). */
export const LOOP_POSITION_TOLERANCE_MS = 2_000
/** After this many failures inside the window, stop retrying (rule 5). */
export const REBUILD_FAILURE_LIMIT = 3
export const REBUILD_FAILURE_WINDOW_MS = 10 * 60 * 1000

export type ContextStatus = 'running' | 'suspended' | 'closed' | 'interrupted'

export interface SoundscapeSnapshot {
  sceneId: string
  /** Gains exactly as the user set them; a rebuild never changes them (rule 6). */
  gains: Record<string, number>
  loopPositionMs: number
}

export interface RebuildState {
  failures: number
  firstFailureAtMs: number | null
  rebuilds: number
}

export const NO_REBUILDS: RebuildState = { failures: 0, firstFailureAtMs: null, rebuilds: 0 }

export interface RebuildDecision {
  state: RebuildState
  action: 'rebuild' | 'request_gesture' | 'give_up' | 'nothing_to_do'
  /** Snapshot to rebuild from, with the loop position clamped to tolerance. */
  snapshot: SoundscapeSnapshot | null
  /** Key the catalog owns for the message shown when retrying stops. */
  messageKey: string | null
}

/**
 * Decides what to do about a context status. A suspended context is rebuilt;
 * where the platform blocks autoplay the caller is told a gesture is needed
 * rather than being left to fail silently (rule 2).
 */
export function planRebuild(input: {
  status: ContextStatus
  /**
   * The soundscape playing when the context was lost, or null when none is
   * playing yet. A context can suspend or close before the first scene starts,
   * and then there is nothing to restore: the rebuild is still counted and the
   * caller still resumes, it just restores no soundscape. Null is a real state
   * here, so the input says so instead of the caller inventing a scene.
   */
  snapshot: SoundscapeSnapshot | null
  nowMs: number
  gestureAvailable: boolean
  state: RebuildState
}): RebuildDecision {
  if (input.status === 'running') {
    return { state: input.state, action: 'nothing_to_do', snapshot: null, messageKey: null }
  }
  const windowExpired =
    input.state.firstFailureAtMs !== null &&
    input.nowMs - input.state.firstFailureAtMs > REBUILD_FAILURE_WINDOW_MS
  const failures = windowExpired ? 0 : input.state.failures
  if (failures >= REBUILD_FAILURE_LIMIT) {
    return {
      state: input.state,
      action: 'give_up',
      snapshot: null,
      messageKey: 'focus.audio.rebuild.stopped',
    }
  }
  if (!input.gestureAvailable) {
    return {
      state: input.state,
      action: 'request_gesture',
      snapshot: null,
      messageKey: 'focus.audio.rebuild.tapToResume',
    }
  }
  return {
    state: input.state,
    action: 'rebuild',
    snapshot: input.snapshot ? restoreSnapshot(input.snapshot) : null,
    messageKey: null,
  }
}

/** The snapshot a rebuild uses: same scene, same gains, loop position within tolerance. */
export function restoreSnapshot(snapshot: SoundscapeSnapshot): SoundscapeSnapshot {
  const clamped = Math.max(0, Math.round(snapshot.loopPositionMs))
  return {
    sceneId: snapshot.sceneId,
    gains: { ...snapshot.gains },
    loopPositionMs: clamped,
  }
}

/** Records an attempt. A failure inside the window counts toward the limit (rule 5). */
export function recordRebuild(
  state: RebuildState,
  outcome: 'ok' | 'failed',
  nowMs: number,
): RebuildState {
  if (outcome === 'ok') {
    return { failures: 0, firstFailureAtMs: null, rebuilds: state.rebuilds + 1 }
  }
  const expired =
    state.firstFailureAtMs !== null && nowMs - state.firstFailureAtMs > REBUILD_FAILURE_WINDOW_MS
  const failures = expired ? 1 : state.failures + 1
  return {
    failures,
    firstFailureAtMs: expired || state.firstFailureAtMs === null ? nowMs : state.firstFailureAtMs,
    rebuilds: state.rebuilds,
  }
}

/**
 * The session timer never pauses or resets because of an audio problem
 * (rule 4). Exposed as a value so the timer code has nothing to decide.
 */
export function timerAffectedByAudio(): false {
  return false
}

/** One diagnostics line: how many rebuilds, and whether retrying stopped (rule 7). */
export function rebuildDiagnostic(state: RebuildState): {
  rebuilds: number
  retrying: boolean
} {
  return { rebuilds: state.rebuilds, retrying: state.failures < REBUILD_FAILURE_LIMIT }
}
