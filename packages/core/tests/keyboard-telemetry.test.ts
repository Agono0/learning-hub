import { describe, expect, it } from 'vitest'
import {
  FORBIDDEN_KEYS,
  checkTelemetryPayload,
  keyboardUsedFlag,
  telemetryDisclosureKey,
} from '../src/keyfirst/telemetry'

describe('keyboard telemetry is never collected', () => {
  it('accepts a payload with no keyboard data', () => {
    expect(checkTelemetryPayload({ screen: 'review', durationMs: 1200 })).toEqual({
      ok: true,
      rejected: [],
    })
  })

  it('rejects a keystroke field at the top level', () => {
    expect(checkTelemetryPayload({ keystroke: 'j' }).ok).toBe(false)
    expect(checkTelemetryPayload({ key: 'Enter' }).rejected).toEqual(['key'])
  })

  it('rejects keyboard data nested anywhere in the payload', () => {
    const verdict = checkTelemetryPayload({ event: { detail: { shortcuts: ['Mod+K'] } } })
    expect(verdict.ok).toBe(false)
    expect(verdict.rejected).toEqual(['event.detail.shortcuts'])
  })

  it('rejects keyboard data inside an array', () => {
    expect(checkTelemetryPayload({ batch: [{ combo: 'Mod+N' }] }).ok).toBe(false)
  })

  it('refuses every field name it declares forbidden', () => {
    for (const field of FORBIDDEN_KEYS) {
      expect(checkTelemetryPayload({ [field]: 1 }).ok).toBe(false)
    }
  })

  it('allows only a used-or-not flag, and says there is nothing to switch off', () => {
    expect(keyboardUsedFlag(true)).toEqual({ keyboardUsed: true })
    expect(checkTelemetryPayload(keyboardUsedFlag(false)).ok).toBe(true)
    expect(telemetryDisclosureKey()).toBe('klm.telemetry.never')
  })
})
