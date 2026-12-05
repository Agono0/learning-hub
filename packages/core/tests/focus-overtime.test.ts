/** Overtime after the planned end (spec 08 file 17, AMB-1701). */
import { describe, expect, it } from 'vitest'
import {
  OVERTIME_DISPLAY_CAP_MINUTES,
  autoEndsAtZero,
  judgementalCopy,
  overtimePrompt,
  plannedAndActual,
  statsBreakdown,
  timerDisplay,
} from '../src/focus/long/overtime'

describe('the timer', () => {
  it('counts down, then counts overtime with a label', () => {
    expect(timerDisplay(25, 10)).toEqual({ kind: 'countdown', minutesLeft: 15, label: null })
    expect(timerDisplay(25, 40)).toEqual({ kind: 'overtime', minutes: 15, label: 'overtime' })
  })

  it('stops counting up at the cap and says over 16 hours', () => {
    expect(OVERTIME_DISPLAY_CAP_MINUTES).toBe(999)
    expect(timerDisplay(25, 25 + 999)).toEqual({ kind: 'capped', label: 'over 16 hours' })
  })

  it('never ends a session by itself', () => {
    expect(autoEndsAtZero()).toBe(false)
  })
})

describe('recording', () => {
  it('keeps planned and actual apart', () => {
    expect(plannedAndActual(25, 40)).toEqual({
      plannedMinutes: 25,
      actualMinutes: 40,
      overtimeMinutes: 15,
    })
    expect(plannedAndActual(25, 20).overtimeMinutes).toBe(0)
  })

  it('counts overtime in focus time and shows it separately', () => {
    expect(statsBreakdown({ planned: 25, overtime: 15 })).toEqual({
      focus: 40,
      planned: 25,
      overtime: 15,
    })
  })
})

describe('the prompt and the copy', () => {
  it('prompts once after an hour of overtime and idling, then stays quiet', () => {
    expect(overtimePrompt({ overtimeMinutes: 30, idleMinutes: 90, alreadyShown: false })).toBeNull()
    expect(overtimePrompt({ overtimeMinutes: 70, idleMinutes: 70, alreadyShown: false })).toMatch(
      /Keep going/,
    )
    expect(overtimePrompt({ overtimeMinutes: 70, idleMinutes: 70, alreadyShown: true })).toBeNull()
  })

  it('never suggests the user should have stopped', () => {
    expect(judgementalCopy('Still going. Keep going, or end the session when you are ready.')).toBe(
      false,
    )
    expect(judgementalCopy('You should have stopped earlier.')).toBe(true)
  })
})
