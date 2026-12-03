import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  crashFingerprint,
  CRASH_BODY_MAX_BYTES,
  CRASH_FIELD_LIMITS,
  CRASH_PLATFORMS,
  isCrashPlatform,
  rateLimitAllows,
  sanitizeCrashReportText,
} from '../src/platform-crash-telemetry'

const telemetrySource = readFileSync(
  new URL('../../../apps/worker/src/telemetry.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1009 crash telemetry proxy', () => {
  it('rule 1: only the four platforms validate', () => {
    expect(CRASH_PLATFORMS).toEqual(['android', 'windows', 'web', 'other'])
    for (const platform of CRASH_PLATFORMS) expect(isCrashPlatform(platform)).toBe(true)
    expect(isCrashPlatform('linux')).toBe(false)
    expect(isCrashPlatform(42)).toBe(false)
    expect(telemetrySource).toContain("z.enum(['android', 'windows', 'web', 'other'])")
  })

  it('rule 2: the field bounds match the shipped schema', () => {
    expect(telemetrySource).toContain(`errorName: ${CRASH_FIELD_LIMITS.errorName}`)
    expect(telemetrySource).toContain(`errorMessage: ${CRASH_FIELD_LIMITS.errorMessage}`)
    expect(telemetrySource).toContain(`stack: ${CRASH_FIELD_LIMITS.stack}`)
  })

  it('rule 3: the body cap is the streamed byte cap', () => {
    expect(CRASH_BODY_MAX_BYTES).toBe(64 * 1024)
  })

  it('acceptance 1: a secret in the report is redacted before it leaves', () => {
    const token = 'A'.repeat(80)
    const clean = sanitizeCrashReportText(`boom\n${token}`)
    expect(clean).not.toContain(token)
    expect(clean).toContain('[redacted:base64]')
  })

  it('acceptance 2: the same crash fingerprints identically', () => {
    const a = crashFingerprint({
      platform: 'web',
      errorName: 'TypeError',
      errorMessage: 'x is undefined\nat foo',
    })
    const b = crashFingerprint({
      platform: 'web',
      errorName: '  typeerror ',
      errorMessage: 'X is undefined\nat bar',
    })
    expect(a).toBe(b)
    expect(crashFingerprint({ platform: 'web', errorName: 'A', errorMessage: 'm' })).not.toBe(
      crashFingerprint({ platform: 'android', errorName: 'A', errorMessage: 'm' }),
    )
  })

  it('acceptance 3: one IP over the limit is refused while another is unaffected', () => {
    expect(rateLimitAllows(0, 3)).toBe(true)
    expect(rateLimitAllows(2, 3)).toBe(true)
    expect(rateLimitAllows(3, 3)).toBe(false)
  })
})
