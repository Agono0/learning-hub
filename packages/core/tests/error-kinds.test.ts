/**
 * Error kinds and envelope (spec 22/01 REL-105).
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ACTION,
  ERROR_CODE_KINDS,
  ERROR_KINDS,
  duplicateCodes,
  parseRetryAfter,
  resolveErrorEnvelope,
} from '../src/errors/kinds'

describe('code map', () => {
  it('no code maps to two kinds, and the shipped map has no duplicates', () => {
    expect(duplicateCodes()).toEqual([])
    expect(
      duplicateCodes([
        ['a', 'input'],
        ['a', 'conflict'],
        ['b', 'input'],
      ]),
    ).toEqual(['a'])
  })

  it('every kind has a default action and at least one code', () => {
    for (const kind of ERROR_KINDS) {
      expect(DEFAULT_ACTION[kind]).toBeTruthy()
      expect(Object.values(ERROR_CODE_KINDS)).toContain(kind)
    }
  })
})

describe('resolveErrorEnvelope', () => {
  it('maps each kind to its default action', () => {
    const cases: Array<[string, string]> = [
      ['validation_failed', 'show_field'],
      ['role_too_low', 'name_role'],
      ['version_conflict', 'offer_refresh'],
      ['service_unavailable', 'retry_later'],
      ['offline', 'offer_local_work'],
      ['internal_error', 'offer_diagnostics'],
    ]
    for (const [code, action] of cases) expect(resolveErrorEnvelope({ code }).action).toBe(action)
  })

  it('an unknown code renders the internal message and reports the code to log', () => {
    const r = resolveErrorEnvelope({ code: 'brand_new_code', message: 'Server says hi' })
    expect(r.envelope.kind).toBe('internal')
    expect(r.envelope.messageKey).toBe('errors.internal')
    expect(r.unknownCode).toBe('brand_new_code')
    expect(JSON.stringify(r)).not.toContain('Server says hi')
  })

  it('garbage input is internal with an unknown marker', () => {
    expect(resolveErrorEnvelope(null).unknownCode).toBe('unknown')
    expect(resolveErrorEnvelope('boom').envelope.kind).toBe('internal')
  })

  it('a rate limited response carries a bounded wait', () => {
    expect(
      resolveErrorEnvelope({ code: 'rate_limited', retryAfterSec: 12.2 }).envelope.retryAfterSec,
    ).toBe(13)
    expect(resolveErrorEnvelope({ code: 'rate_limited' }).envelope.retryAfterSec).toBe(30)
    expect(
      resolveErrorEnvelope({ code: 'rate_limited', retryAfterSec: 99999 }).envelope.retryAfterSec,
    ).toBe(3600)
    expect(
      resolveErrorEnvelope({ code: 'rate_limited', retryAfterSec: Number.NaN }).envelope
        .retryAfterSec,
    ).toBe(30)
  })

  it('a conflict says which copy was kept', () => {
    expect(
      resolveErrorEnvelope({ code: 'version_conflict', keptCopy: 'theirs' }).envelope.keptCopy,
    ).toBe('theirs')
    expect(resolveErrorEnvelope({ code: 'edited_elsewhere' }).envelope.keptCopy).toBe('yours')
  })
})

describe('parseRetryAfter', () => {
  const NOW = Date.parse('2026-11-30T04:00:00Z')
  it('reads seconds and caps at an hour', () => {
    expect(parseRetryAfter('120', NOW)).toBe(120)
    expect(parseRetryAfter('999999', NOW)).toBe(3600)
  })
  it('reads an HTTP date relative to now', () => {
    expect(parseRetryAfter('Mon, 30 Nov 2026 04:01:00 GMT', NOW)).toBe(60)
    expect(parseRetryAfter('Mon, 30 Nov 2026 03:00:00 GMT', NOW)).toBe(0)
  })
  it('returns null for junk and missing values', () => {
    expect(parseRetryAfter('soon', NOW)).toBeNull()
    expect(parseRetryAfter(null, NOW)).toBeNull()
    expect(parseRetryAfter('-5', NOW)).toBeNull()
  })
})
