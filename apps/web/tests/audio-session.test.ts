import { describe, expect, it } from 'vitest'
import {
  AudioSession,
  MAX_AUTO_RESUMES,
  RESUME_RAMP_MS,
  type AudioSessionEvent,
} from '../src/lib/audio-session'
import { type MixerState } from '@learning-hub/core/audio/mixer'

const MIXER: MixerState = { channels: [], masterVolume: 0.5, duckingEnabled: true }

/** Fake browser surface: controllable visibility, context and engine. */
function fakeAdapters(opts?: { backgroundAudio?: boolean }) {
  const events: AudioSessionEvent[] = []
  const applies: { master: number; fade: number | undefined }[] = []
  const state = {
    hidden: false,
    suspended: false,
    resumeAttempts: 0,
    failuresLeft: 0,
  }
  let visibilityCb: (hidden: boolean) => void = () => {}
  let interruptionCb: () => void = () => {}
  const adapters = {
    resumeContext: async () => {
      state.resumeAttempts += 1
      if (state.failuresLeft > 0) {
        state.failuresLeft -= 1
        throw new Error('resume refused')
      }
      state.suspended = false
    },
    suspendContext: async () => {
      state.suspended = true
    },
    applyMixer: async (m: MixerState, fadeMs?: number) => {
      applies.push({ master: m.masterVolume, fade: fadeMs })
    },
    onVisibilityChange: (cb: (hidden: boolean) => void) => {
      visibilityCb = cb
      return () => {}
    },
    onInterruption: (cb: () => void) => {
      interruptionCb = cb
      return () => {}
    },
    isBackgroundAudioEnabled: () => opts?.backgroundAudio ?? false,
    emit: (e: AudioSessionEvent) => events.push(e),
  }
  return {
    adapters,
    events,
    applies,
    state,
    setHidden: (h: boolean) => visibilityCb(h),
    interrupt: () => interruptionCb(),
  }
}

describe('audio session (AMB-104)', () => {
  it('starts only from a gesture and ramps from zero over 300 ms (rules 1, 4)', async () => {
    const f = fakeAdapters()
    const s = new AudioSession(f.adapters)
    expect(s.status).toBe('idle')
    await s.startFromGesture(MIXER)
    expect(s.status).toBe('playing')
    expect(f.applies).toEqual([
      { master: 0, fade: 0 },
      { master: 0.5, fade: RESUME_RAMP_MS },
    ])
    expect(f.events).toEqual(['audio.started'])
  })

  it('pauses on hidden tab unless background audio is enabled (rule 2)', async () => {
    const f = fakeAdapters()
    const s = new AudioSession(f.adapters)
    await s.startFromGesture(MIXER)
    f.setHidden(true)
    await Promise.resolve()
    expect(s.status).toBe('paused')
    expect(f.state.suspended).toBe(true)
    expect(f.events).toContain('audio.paused')
  })

  it('keeps playing on hidden tab with background audio enabled (rule 2)', async () => {
    const f = fakeAdapters({ backgroundAudio: true })
    const s = new AudioSession(f.adapters)
    await s.startFromGesture(MIXER)
    f.setHidden(true)
    await Promise.resolve()
    expect(s.status).toBe('playing')
    expect(f.state.suspended).toBe(false)
  })

  it('resumes when the user returns, ramping from zero (rules 3, 4)', async () => {
    const f = fakeAdapters()
    const s = new AudioSession(f.adapters)
    await s.startFromGesture(MIXER)
    f.setHidden(true)
    await Promise.resolve()
    f.setHidden(false)
    await new Promise((r) => setTimeout(r, 0))
    expect(s.status).toBe('playing')
    expect(f.events).toContain('audio.resumed')
    const last = f.applies.slice(-2)
    expect(last[0].master).toBe(0)
    expect(last[1]).toEqual({ master: 0.5, fade: RESUME_RAMP_MS })
  })

  it('marks interruptions as paused and never retries in a loop (rules 3, 7)', async () => {
    const f = fakeAdapters()
    const s = new AudioSession(f.adapters)
    await s.startFromGesture(MIXER)
    f.state.failuresLeft = MAX_AUTO_RESUMES
    f.interrupt()
    await Promise.resolve()
    expect(s.status).toBe('paused')
    expect(f.state.resumeAttempts).toBe(1) // no retry from the interruption itself
    await s.resumeFromGesture()
    await s.resumeFromGesture()
    expect(s.status).toBe('blocked')
    expect(f.state.resumeAttempts).toBe(1 + MAX_AUTO_RESUMES)
    expect(f.events.filter((e) => e === 'audio.failed')).toHaveLength(MAX_AUTO_RESUMES)
  })

  it('recovers from a single failed resume without blocking', async () => {
    const f = fakeAdapters()
    const s = new AudioSession(f.adapters)
    await s.startFromGesture(MIXER)
    f.state.failuresLeft = 1
    f.interrupt()
    await Promise.resolve()
    await s.resumeFromGesture() // fails once; still paused, not blocked
    expect(s.status).toBe('paused')
    await s.resumeFromGesture() // user taps again; recovers
    expect(s.status).toBe('playing')
    expect(f.events).toContain('audio.failed')
    expect(f.events).toContain('audio.resumed')
  })

  it('explicit pause suspends the context and keeps the mixer for resume', async () => {
    const f = fakeAdapters()
    const s = new AudioSession(f.adapters)
    await s.startFromGesture(MIXER)
    await s.pause()
    expect(s.status).toBe('paused')
    expect(f.state.suspended).toBe(true)
    expect(s.mixer).toEqual(MIXER)
  })
})
