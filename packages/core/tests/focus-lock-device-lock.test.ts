import { describe, expect, it } from 'vitest'
import {
  DEVICE_CLEAR_WITHIN_MS,
  SECOND_DEVICE_QUESTION_KEY,
  deviceBanner,
  reconnectKeepsEndTime,
  remoteExitAllowed,
  secondDeviceStart,
  sessionsMergeElapsed,
} from '../src/focus-lock/device-lock'

const state = {
  deviceId: 'laptop',
  deviceLabel: 'Ahmed laptop',
  remainingMs: 1_200_000,
  endsAtMs: 1_800_001_200_000,
}

describe('lock state across devices (AMB-1306)', () => {
  it('shows a read only banner with the device label and no exit control', () => {
    const banner = deviceBanner(state, 'phone')
    expect(banner.show).toBe(true)
    expect(banner.deviceLabel).toBe('Ahmed laptop')
    expect(banner.remainingMs).toBe(1_200_000)
    expect(banner.exitControl).toBe(false)
    expect(deviceBanner(state, 'laptop').show).toBe(false)
    expect(deviceBanner(null, 'phone').show).toBe(false)
  })

  it('asks once on a second device and defaults to keeping both sessions', () => {
    const asked = secondDeviceStart(true)
    expect(asked.ask).toBe(true)
    expect(asked.messageKey).toBe(SECOND_DEVICE_QUESTION_KEY)
    expect(asked.defaultChoice).toBe('keep-both')
    expect(secondDeviceStart(false).ask).toBe(false)
  })

  it('never merges the elapsed time of two sessions', () => {
    expect(sessionsMergeElapsed()).toBe(false)
  })

  it('keeps the end time across a reconnect', () => {
    const nowMs = state.endsAtMs - 600_000
    expect(reconnectKeepsEndTime(state.endsAtMs, nowMs)).toEqual({
      endsAtMs: state.endsAtMs,
      remainingMs: 600_000,
    })
    expect(reconnectKeepsEndTime(state.endsAtMs, state.endsAtMs + 60_000).remainingMs).toBe(0)
  })

  it('has no remote exit path', () => {
    expect(remoteExitAllowed('laptop', 'phone')).toBe(false)
    expect(remoteExitAllowed('laptop', 'laptop')).toBe(true)
    expect(DEVICE_CLEAR_WITHIN_MS).toBe(5_000)
  })
})
