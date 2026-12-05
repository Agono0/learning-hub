import { describe, expect, it } from 'vitest'
import {
  DUCK_DB,
  IDLE_INTERRUPTION_STATE,
  INTERRUPTION_CLASSES,
  INTERRUPTION_DEBOUNCE_MS,
  RESUME_FADE_MS,
  applyInterruption,
  pauseReasonKey,
  resumeGain,
  userPausedDuringInterruption,
} from '../src/audio/recovery/interruption'

describe('audio interruptions (AMB-2000)', () => {
  it('knows three interruption classes plus none', () => {
    expect(INTERRUPTION_CLASSES).toEqual(['transient', 'ducking', 'permanent', 'none'])
  })

  it('ducks by 12 dB for a navigation prompt and restores after', () => {
    const ducked = applyInterruption(IDLE_INTERRUPTION_STATE, { kind: 'duck', atMs: 1000 })
    expect(ducked.action).toBe('duck')
    expect(ducked.duckDb).toBe(DUCK_DB)
    const restored = applyInterruption(ducked.state, { kind: 'ended', atMs: 5000 })
    expect(restored.action).toBe('restore')
    expect(restored.fadeMs).toBe(RESUME_FADE_MS)
  })

  it('resumes automatically after a short transient', () => {
    const paused = applyInterruption(IDLE_INTERRUPTION_STATE, {
      kind: 'transient',
      atMs: 1000,
      durationMs: 4000,
    })
    expect(paused.action).toBe('pause')
    expect(paused.state.active).toBe('transient')
    expect(applyInterruption(paused.state, { kind: 'ended', atMs: 6000 }).action).toBe('resume')
  })

  it('treats a transient over 30 seconds as permanent', () => {
    const paused = applyInterruption(IDLE_INTERRUPTION_STATE, {
      kind: 'transient',
      atMs: 1000,
      durationMs: 45_000,
    })
    expect(paused.state.active).toBe('permanent')
    expect(applyInterruption(paused.state, { kind: 'ended', atMs: 60_000 }).action).toBe(
      'stay_paused',
    )
  })

  it('a call pauses and never resumes', () => {
    const paused = applyInterruption(
      IDLE_INTERRUPTION_STATE,
      { kind: 'permanent', atMs: 1000 },
      { cause: 'call' },
    )
    expect(paused.action).toBe('pause')
    expect(paused.state.cause).toBe('call')
    expect(applyInterruption(paused.state, { kind: 'ended', atMs: 90_000 }).action).toBe(
      'stay_paused',
    )
  })

  it('a user pause during the interruption wins over an automatic resume', () => {
    const paused = applyInterruption(IDLE_INTERRUPTION_STATE, {
      kind: 'transient',
      atMs: 1000,
      durationMs: 3000,
    })
    const held = userPausedDuringInterruption(paused.state)
    expect(applyInterruption(held, { kind: 'ended', atMs: 5000 }).action).toBe('stay_paused')
  })

  it('absorbs a second event inside two seconds', () => {
    const first = applyInterruption(IDLE_INTERRUPTION_STATE, { kind: 'duck', atMs: 1000 })
    const second = applyInterruption(first.state, {
      kind: 'duck',
      atMs: 1000 + INTERRUPTION_DEBOUNCE_MS - 1,
    })
    expect(second.action).toBe('keep_playing')
    expect(second.state.lastEventAtMs).toBe(1000)
  })

  it('accepts a second event after the debounce window', () => {
    const first = applyInterruption(IDLE_INTERRUPTION_STATE, { kind: 'duck', atMs: 1000 })
    const second = applyInterruption(first.state, {
      kind: 'duck',
      atMs: 1000 + INTERRUPTION_DEBOUNCE_MS,
    })
    expect(second.action).toBe('duck')
  })

  it('a missing event is not fatal', () => {
    const d = applyInterruption(IDLE_INTERRUPTION_STATE, null)
    expect(d.action).toBe('keep_playing')
    expect(d.state).toBe(IDLE_INTERRUPTION_STATE)
  })

  it('resumes at the previous gain, not a louder default', () => {
    const state = { ...IDLE_INTERRUPTION_STATE, gainBefore: 0.35 }
    expect(resumeGain(state)).toBe(0.35)
  })

  it('names the reason in a catalog key, never in English', () => {
    const call = applyInterruption(
      IDLE_INTERRUPTION_STATE,
      { kind: 'permanent', atMs: 1 },
      { cause: 'call' },
    )
    expect(pauseReasonKey(call.state)).toBe('focus.audio.paused.call')
    expect(pauseReasonKey(IDLE_INTERRUPTION_STATE)).toBeNull()
  })

  it('records no detail about the other app', () => {
    const paused = applyInterruption(
      IDLE_INTERRUPTION_STATE,
      { kind: 'permanent', atMs: 1 },
      { cause: 'media' },
    )
    expect(paused.state.cause).toBe('other_app')
    expect(JSON.stringify(paused.state)).not.toContain('media')
  })
})
