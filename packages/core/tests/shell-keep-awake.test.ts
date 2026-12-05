import { describe, expect, it } from 'vitest'
import {
  AWAKE_DIM_AFTER_MS,
  AWAKE_DIM_LEVEL,
  IDLE_PROMPT_AFTER_MS,
  IDLE_SNOOZE_MS,
  LOW_BATTERY_PERCENT,
  LOW_BATTERY_REASON_KEY,
  awakeDimLevel,
  idlePrompt,
  idleUsesSensors,
  keepAwakeDecision,
  snoozeUntil,
} from '../src/shell/keep-awake'

describe('keep awake and idle behavior (AMB-1004)', () => {
  it('keeps the screen awake only when the user asked for it', () => {
    expect(keepAwakeDecision({ requested: false, batteryPercent: 80 })).toEqual({
      allowed: false,
      reason: 'not-requested',
    })
    expect(keepAwakeDecision({ requested: true, batteryPercent: 80 })).toEqual({ allowed: true })
    expect(keepAwakeDecision({ requested: true, batteryPercent: null })).toEqual({ allowed: true })
  })

  it('drops the request below 15 percent with a reason, unless charging', () => {
    expect(LOW_BATTERY_PERCENT).toBe(15)
    expect(keepAwakeDecision({ requested: true, batteryPercent: 14 })).toEqual({
      allowed: false,
      reason: 'low-battery',
      messageKey: LOW_BATTERY_REASON_KEY,
    })
    expect(keepAwakeDecision({ requested: true, batteryPercent: 14, charging: true })).toEqual({
      allowed: true,
    })
    expect(keepAwakeDecision({ requested: true, batteryPercent: 15 })).toEqual({ allowed: true })
  })

  it('offers a pause after ten idle minutes, never in a focus lock session', () => {
    expect(IDLE_PROMPT_AFTER_MS).toBe(600_000)
    const nowMs = 1_800_000_000_000
    expect(
      idlePrompt({ idleMs: IDLE_PROMPT_AFTER_MS, focusLock: false, snoozedUntilMs: null, nowMs }),
    ).toEqual({ show: true })
    expect(
      idlePrompt({ idleMs: IDLE_PROMPT_AFTER_MS, focusLock: true, snoozedUntilMs: null, nowMs }),
    ).toEqual({ show: false })
    expect(
      idlePrompt({
        idleMs: IDLE_PROMPT_AFTER_MS - 1,
        focusLock: false,
        snoozedUntilMs: null,
        nowMs,
      }),
    ).toEqual({ show: false })
  })

  it('snoozes the offer for fifteen minutes', () => {
    const nowMs = 1_800_000_000_000
    expect(IDLE_SNOOZE_MS).toBe(900_000)
    const until = snoozeUntil(nowMs)
    expect(until - nowMs).toBe(IDLE_SNOOZE_MS)
    expect(
      idlePrompt({
        idleMs: IDLE_PROMPT_AFTER_MS * 2,
        focusLock: false,
        snoozedUntilMs: until,
        nowMs,
      }),
    ).toEqual({ show: false })
    expect(
      idlePrompt({
        idleMs: IDLE_PROMPT_AFTER_MS * 2,
        focusLock: false,
        snoozedUntilMs: until,
        nowMs: until,
      }),
    ).toEqual({ show: true })
  })

  it('never uses the camera or the microphone to detect idle', () => {
    expect(idleUsesSensors()).toEqual({ camera: false, microphone: false })
  })

  it('dims a step after a minute of no input while awake', () => {
    expect(awakeDimLevel(AWAKE_DIM_AFTER_MS - 1, true)).toBe(0)
    expect(awakeDimLevel(AWAKE_DIM_AFTER_MS, true)).toBe(AWAKE_DIM_LEVEL)
    expect(awakeDimLevel(AWAKE_DIM_AFTER_MS * 3, false)).toBe(0)
  })
})
