/** Pausing for a long time (spec 08 file 17, AMB-1705). */
import { describe, expect, it } from 'vitest'
import {
  LONG_PAUSE_RECOVERY_HOURS,
  PAUSE_PROMPT_MINUTES,
  longPauseRecovery,
  pauseControl,
  pauseInterval,
  pausePrompt,
  pausedTimeCounts,
  promptEndsSession,
  remainingAfterResume,
} from '../src/focus/long/long-pause'

describe('paused time', () => {
  it('never counts toward focus minutes', () => {
    expect(pausedTimeCounts(7200)).toBe(0)
  })

  it('keeps the remaining time exactly as it was', () => {
    expect(remainingAfterResume(640)).toBe(640)
  })
})

describe('the prompt', () => {
  it('appears after thirty minutes and never ends the session', () => {
    expect(PAUSE_PROMPT_MINUTES).toBe(30)
    expect(pausePrompt(29, false)).toBeNull()
    expect(pausePrompt(30, false)).toMatch(/Resume/)
    expect(pausePrompt(30, true)).toBeNull()
    expect(promptEndsSession()).toBe(false)
  })
})

describe('a very long pause', () => {
  it('offers end and keep after twelve hours, keeping the time by default', () => {
    expect(LONG_PAUSE_RECOVERY_HOURS).toBe(12)
    expect(longPauseRecovery(6)).toBeNull()
    expect(longPauseRecovery(13)).toEqual({ offer: 'end-and-keep', default: 'keep' })
  })

  it('records a pause across midnight with its interval', () => {
    const interval = pauseInterval(1_000, 4_000)
    expect(interval.seconds).toBe(3)
    expect(interval.fromMs).toBe(1_000)
    expect(interval.toMs).toBe(4_000)
  })

  it('uses one control in one place for pause and resume', () => {
    expect(pauseControl()).toEqual({ single: true })
  })
})
