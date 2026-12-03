/**
 * PLAT-1046 — retry wiring. The constants are read from the shipped core error module; the rules
 * are class-based and the backoff is bounded at both ends.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  PERMANENT_CODES,
  RETRY_BASE_MS,
  RETRY_CAP_MS,
  RETRY_MAX_ATTEMPTS,
  TRANSIENT_CODES,
  classificationsAgree,
  isTransient,
  nextRetryMs,
  shouldRetry,
} from './contracts/platform-error-retry'

const errors = readFileSync(
  new URL('../../../packages/core/src/errors/index.ts', import.meta.url),
  'utf8',
)

const shipped = (name: string): number =>
  Number(new RegExp(`export const ${name} = ([\\d_]+)`).exec(errors)?.[1]?.replace(/_/g, ''))

describe('the constants are the shipped ones', () => {
  it('attempts, base and cap', () => {
    expect(shipped('RETRY_MAX_ATTEMPTS')).toBe(RETRY_MAX_ATTEMPTS)
    expect(shipped('RETRY_BASE_MS')).toBe(RETRY_BASE_MS)
    expect(shipped('RETRY_CAP_MS')).toBe(RETRY_CAP_MS)
  })
})

describe('only transient classes retry (rule 2)', () => {
  it('transient codes retry while attempts remain', () => {
    for (const code of TRANSIENT_CODES) {
      expect(isTransient(code)).toBe(true)
      expect(shouldRetry(code, 0)).toBe(true)
    }
  })

  it('permanent codes never retry', () => {
    for (const code of PERMANENT_CODES) {
      expect(isTransient(code)).toBe(false)
      expect(shouldRetry(code, 0)).toBe(false)
    }
  })

  it('no retry past the attempt limit', () => {
    expect(shouldRetry('timeout', RETRY_MAX_ATTEMPTS)).toBe(false)
  })
})

describe('backoff is bounded (rule 3)', () => {
  it('doubles from the base and never exceeds the cap', () => {
    expect(nextRetryMs(1)).toBe(RETRY_BASE_MS)
    expect(nextRetryMs(2)).toBe(RETRY_BASE_MS * 2)
    expect(nextRetryMs(20)).toBe(RETRY_CAP_MS)
    for (let attempt = 1; attempt <= 30; attempt += 1) {
      expect(nextRetryMs(attempt)).toBeLessThanOrEqual(RETRY_CAP_MS)
    }
  })
})

describe('core and web agree on the shared classes (rule 4)', () => {
  it('classifies each shared code the same way', () => {
    expect(classificationsAgree('timeout', 'timeout')).toBe(true)
    expect(classificationsAgree('validation', 'validation')).toBe(true)
    expect(classificationsAgree('timeout', 'validation')).toBe(false)
  })
})
