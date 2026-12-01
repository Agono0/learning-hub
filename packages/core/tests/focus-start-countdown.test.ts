/** The countdown before the sound begins (spec 08 file 27, AMB-2701). */
import { describe, expect, it } from 'vitest'
import {
  MAX_COUNTDOWN_SECONDS,
  beginCountdown,
  chimeAllowed,
  inputDuringCountdown,
  leaveScreen,
  liveAnnouncement,
  tick,
  timerRuns,
} from '../src/focus/start/countdown'

describe('lengths', () => {
  it('is off by default and accepts the three offered lengths', () => {
    expect(beginCountdown(0).active).toBe(false)
    for (const seconds of [3, 5, 10]) expect(beginCountdown(seconds).remaining).toBe(seconds)
  })

  it('refuses a length the app does not offer and never runs past ten seconds', () => {
    expect(beginCountdown(7).active).toBe(false)
    expect(MAX_COUNTDOWN_SECONDS).toBe(10)
    expect(beginCountdown(10).remaining).toBeLessThanOrEqual(MAX_COUNTDOWN_SECONDS)
  })
})

describe('during the countdown', () => {
  it('starts immediately on any input', () => {
    const result = inputDuringCountdown()
    expect(result.sessionStarted).toBe(true)
    expect(result.state.active).toBe(false)
  })

  it('counts down and ends at zero', () => {
    let state = beginCountdown(3)
    state = tick(state)
    expect(state).toMatchObject({ active: true, remaining: 2 })
    state = tick(tick(state))
    expect(state).toMatchObject({ active: false, remaining: 0 })
  })

  it('keeps the timer stopped, then lets it run', () => {
    const state = beginCountdown(5)
    expect(timerRuns(state)).toBe(false)
    expect(timerRuns({ active: false, remaining: 0, chime: false })).toBe(true)
  })

  it('cancels with no session when the screen is left', () => {
    const result = leaveScreen(beginCountdown(10))
    expect(result.sessionCreated).toBe(false)
    expect(result.state.active).toBe(false)
  })
})

describe('sound and announcement', () => {
  it('plays a chime only when the user chose one', () => {
    expect(chimeAllowed(beginCountdown(5))).toBe(false)
    expect(chimeAllowed(beginCountdown(5, { chime: true }))).toBe(true)
    expect(chimeAllowed(beginCountdown(0, { chime: true }))).toBe(false)
  })

  it('announces the live count, and nothing when it is off', () => {
    expect(liveAnnouncement(beginCountdown(3))).toBe('3')
    expect(liveAnnouncement(tick(beginCountdown(3)))).toBe('2')
    expect(liveAnnouncement(beginCountdown(0))).toBeNull()
  })
})
