/**
 * What the add-a-device panel says about the code it is showing.
 *
 * The rows are the ones a reader meets: a countdown that reads as a clock rather than a number that
 * changes every tick, a resend that stays shut for thirty seconds so a second press cannot replace a
 * code already being typed into the other browser, and a live region that stays quiet between the
 * moments it has something to say.
 */
import { describe, expect, it } from 'vitest'
import { deviceCodeView } from '../src/components/settings/device-code-countdown'

const issuedAtMs = 1_000_000
const expiresAtMs = issuedAtMs + 10 * 60_000

const view = (nowMs: number, lastAnnouncedMs: number | null = null) =>
  deviceCodeView({ issuedAtMs, expiresAtMs, nowMs, lastAnnouncedMs })

describe('deviceCodeView', () => {
  it('counts down in the coarse text a clock reads in', () => {
    expect(view(issuedAtMs).countdown).toBe('10m')
    expect(view(issuedAtMs + 20_000).countdown).toBe('9m 40s')
    expect(view(issuedAtMs + 9 * 60_000).countdown).toBe('1m')
    expect(view(issuedAtMs + 9 * 60_000 + 1_000).countdown).toBe('59s')
    expect(view(issuedAtMs + 9 * 60_000 + 55_000).countdown).toBe('5s')
    expect(view(expiresAtMs).countdown).toBe('Expired')
    expect(view(expiresAtMs + 60_000).countdown).toBe('Expired')
  })

  it('calls the code expired only once it has', () => {
    expect(view(expiresAtMs - 1_000).expired).toBe(false)
    expect(view(expiresAtMs).expired).toBe(true)
  })

  it('keeps resend shut for thirty seconds', () => {
    expect(view(issuedAtMs + 29_000).canResend).toBe(false)
    expect(view(issuedAtMs + 30_000).canResend).toBe(true)
  })

  it('does not let the live region speak more than once every thirty seconds', () => {
    expect(view(issuedAtMs, null).announce).toBe(true)
    expect(view(issuedAtMs + 20_000, issuedAtMs + 10_000).announce).toBe(false)
    expect(view(issuedAtMs + 40_000, issuedAtMs + 10_000).announce).toBe(true)
  })

  it('speaks every second of the last ten, which is the part a reader has to act on', () => {
    const lastTenStarts = expiresAtMs - 10_000
    expect(view(lastTenStarts, lastTenStarts - 1_000).announce).toBe(true)
    expect(view(expiresAtMs - 5_000, expiresAtMs - 6_000).announce).toBe(true)
  })
})
