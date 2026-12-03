import { describe, expect, it } from 'vitest'
import {
  CRASH_DEDUPE_WINDOW_MS,
  CRASH_ENDPOINT,
  CRASH_PAYLOAD_FIELDS,
  CRASH_PLATFORMS,
  crashFingerprint,
  crashPlatform,
  prunableFingerprints,
  reportDeliveryContract,
  sanitizeCrashText,
  shouldReportCrash,
  stripCrashSecrets,
} from '../src/platform-telemetry'

describe('crash telemetry (PLAT-964)', () => {
  it('strips password-shaped tokens and credentials before sending (rule 1)', () => {
    const raw = 'login failed password=hunter2 while posting Bearer abc.def.ghi from /home/ag/notes'
    const clean = stripCrashSecrets(raw)
    expect(clean).not.toContain('hunter2')
    expect(clean).not.toContain('abc.def.ghi')
    expect(clean).not.toContain('/home/ag/')
    expect(clean).toContain('password=[REDACTED]')
  })

  it('composes secret stripping with known-item redaction (rule 1)', () => {
    const clean = sanitizeCrashText('deck "Biology 101" exploded', { titles: ['Biology 101'] })
    expect(clean).not.toContain('Biology 101')
    expect(clean).toContain('[redacted:title]')
  })

  it('sends one report per fingerprint per 60 second window (rule 2, acceptance 2)', () => {
    expect(CRASH_DEDUPE_WINDOW_MS).toBe(60_000)
    const key = crashFingerprint('TypeError', 'x is undefined', 'DeckView')
    expect(key).toBe('TypeError::x is undefined::DeckView')
    expect(shouldReportCrash(undefined, 1_000)).toBe(true)
    expect(shouldReportCrash(1_000, 30_000)).toBe(false)
    expect(shouldReportCrash(1_000, 61_000)).toBe(true)
    const cache = new Map<string, number>([
      ['old', 0],
      ['fresh', 59_000],
    ])
    expect(prunableFingerprints(cache, 60_000)).toEqual(['old'])
  })

  it('posts to the fixed proxy path with a fixed payload shape (rules 3-5)', () => {
    expect(CRASH_ENDPOINT).toBe('/api/v1/telemetry/crash')
    expect(CRASH_PLATFORMS).toEqual(['android', 'windows', 'web', 'other'])
    expect(crashPlatform('android')).toBe('android')
    expect(crashPlatform('linux-desktop')).toBeNull()
    expect(CRASH_PAYLOAD_FIELDS).not.toContain('userId')
    expect(CRASH_PAYLOAD_FIELDS).not.toContain('email')
    expect(CRASH_PAYLOAD_FIELDS).toContain('timestamp')
  })

  it('is fire-and-forget (rule 6)', () => {
    expect(reportDeliveryContract()).toEqual({ retries: false, blocksApp: false })
  })
})
