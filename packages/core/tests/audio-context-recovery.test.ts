import { describe, expect, it } from 'vitest'
import {
  LOOP_POSITION_TOLERANCE_MS,
  NO_REBUILDS,
  REBUILD_FAILURE_LIMIT,
  REBUILD_FAILURE_WINDOW_MS,
  planRebuild,
  rebuildDiagnostic,
  recordRebuild,
  restoreSnapshot,
  timerAffectedByAudio,
} from '../src/audio/recovery/context-recovery'

const snapshot = { sceneId: 'rain', gains: { rain: 0.4, thunder: 0.2 }, loopPositionMs: 1234 }

describe('rebuilding a lost audio context (AMB-2002)', () => {
  it('rebuilds with no snapshot when no soundscape is playing yet', () => {
    const d = planRebuild({
      status: 'suspended',
      snapshot: null,
      nowMs: 1_000,
      gestureAvailable: true,
      state: NO_REBUILDS,
    })
    expect(d.action).toBe('rebuild')
    expect(d.snapshot).toBeNull()
  })

  it('rebuilds a suspended context from the stored snapshot', () => {
    const d = planRebuild({
      status: 'suspended',
      snapshot,
      nowMs: 1000,
      gestureAvailable: true,
      state: NO_REBUILDS,
    })
    expect(d.action).toBe('rebuild')
    expect(d.snapshot?.sceneId).toBe('rain')
  })

  it('does nothing when the context is running', () => {
    const d = planRebuild({
      status: 'running',
      snapshot,
      nowMs: 1000,
      gestureAvailable: true,
      state: NO_REBUILDS,
    })
    expect(d.action).toBe('nothing_to_do')
  })

  it('asks for a gesture where autoplay is blocked instead of failing silently', () => {
    const d = planRebuild({
      status: 'closed',
      snapshot,
      nowMs: 1000,
      gestureAvailable: false,
      state: NO_REBUILDS,
    })
    expect(d.action).toBe('request_gesture')
    expect(d.messageKey).toBe('focus.audio.rebuild.tapToResume')
  })

  it('never changes the user s gains', () => {
    const restored = restoreSnapshot(snapshot)
    expect(restored.gains).toEqual({ rain: 0.4, thunder: 0.2 })
  })

  it('restores the loop position within tolerance', () => {
    const restored = restoreSnapshot({
      ...snapshot,
      loopPositionMs: LOOP_POSITION_TOLERANCE_MS + 5000,
    })
    expect(restored.loopPositionMs).toBe(LOOP_POSITION_TOLERANCE_MS + 5000)
    expect(restoreSnapshot({ ...snapshot, loopPositionMs: -10 }).loopPositionMs).toBe(0)
  })

  it('stops retrying after three failures inside ten minutes', () => {
    let state = NO_REBUILDS
    for (let i = 0; i < REBUILD_FAILURE_LIMIT; i += 1)
      state = recordRebuild(state, 'failed', 1000 + i)
    const d = planRebuild({
      status: 'closed',
      snapshot,
      nowMs: 5000,
      gestureAvailable: true,
      state,
    })
    expect(d.action).toBe('give_up')
    expect(d.messageKey).toBe('focus.audio.rebuild.stopped')
  })

  it('a failure outside the window starts the count again', () => {
    let state = recordRebuild(NO_REBUILDS, 'failed', 1000)
    state = recordRebuild(state, 'failed', 2000)
    state = recordRebuild(state, 'failed', 3000)
    const later = recordRebuild(state, 'failed', 3000 + REBUILD_FAILURE_WINDOW_MS + 1)
    expect(later.failures).toBe(1)
    expect(
      planRebuild({
        status: 'closed',
        snapshot,
        nowMs: 3000 + REBUILD_FAILURE_WINDOW_MS + 2,
        gestureAvailable: true,
        state: later,
      }).action,
    ).toBe('rebuild')
  })

  it('a successful rebuild clears the failure count and is counted', () => {
    const failed = recordRebuild(NO_REBUILDS, 'failed', 1000)
    const ok = recordRebuild(failed, 'ok', 2000)
    expect(ok).toEqual({ failures: 0, firstFailureAtMs: null, rebuilds: 1 })
  })

  it('the session timer is never affected by an audio problem', () => {
    expect(timerAffectedByAudio()).toBe(false)
  })

  it('the diagnostic line reports rebuilds and whether retrying continues', () => {
    expect(rebuildDiagnostic(NO_REBUILDS)).toEqual({ rebuilds: 0, retrying: true })
    let state = NO_REBUILDS
    for (let i = 0; i < REBUILD_FAILURE_LIMIT; i += 1)
      state = recordRebuild(state, 'failed', 1000 + i)
    expect(rebuildDiagnostic(state).retrying).toBe(false)
  })
})
