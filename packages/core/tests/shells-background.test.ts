/** A session in a background tab (AMB-3601). */
import { describe, expect, it } from 'vitest'
import {
  asksToKeepTabFocused,
  claimsBackgroundAudio,
  elapsed,
  onAudioSuspended,
  onReturn,
  recordedAt,
  warnsAboutThrottling,
} from '../src/shells/background-tab'

describe('AMB-3601 background tab', () => {
  it('recomputes the timer from timestamps', () => {
    expect(elapsed({ startedAtMs: 1000, nowMs: 61_000 })).toEqual({ seconds: 60, monotonic: true })
    expect(elapsed({ startedAtMs: 5000, nowMs: 4000 }).seconds).toBe(0)
  })

  it('never claims background audio', () => {
    expect(claimsBackgroundAudio()).toBe(false)
  })

  it('marks a suspended audio path and says so on return', () => {
    expect(onAudioSuspended()).toEqual({ marked: 'audio-paused', saysOnReturn: true })
  })

  it('resumes without a catch up burst', () => {
    expect(onReturn()).toEqual({ resumesAnimation: true, catchUpFrames: 0 })
  })

  it('records a due break or end at its scheduled time', () => {
    const result = recordedAt('2026-12-02T09:00:00Z', '2026-12-02T09:20:00Z')
    expect(result.at).toBe('2026-12-02T09:00:00Z')
    expect(result.usedScheduledTime).toBe(true)
  })

  it('never nags about focus or throttling', () => {
    expect(asksToKeepTabFocused()).toBe(false)
    expect(warnsAboutThrottling()).toBe(false)
  })
})
