import { describe, expect, it } from 'vitest'
import {
  MAX_INT_DIGITS,
  canBindNaN,
  intParam,
  parseIntStrict,
  usesBareNumber,
} from '../src/platform-query-params'

describe('strict query parameter readers (PLAT-978)', () => {
  it('rejects every shape a bare Number() would let through (rule 2, acceptance 1)', () => {
    for (const raw of ['-1x', '1.5', '1e3', '0x10', 'Infinity', '', ' ', 'NaN', '--1', '1 2']) {
      expect(parseIntStrict(raw)).toBeNull()
    }
    expect(parseIntStrict(null)).toBeNull()
    expect(parseIntStrict(undefined)).toBeNull()
    expect(MAX_INT_DIGITS).toBe(15)
    expect(parseIntStrict('x'.repeat(16))).toBeNull()
    expect(parseIntStrict('123456789012345')).toBe(123456789012345)
  })

  it('accepts signed base-10 integers (rule 2)', () => {
    expect(parseIntStrict('42')).toBe(42)
    expect(parseIntStrict(' -7 ')).toBe(-7)
    expect(parseIntStrict('+0')).toBe(0)
  })

  it('falls back rather than returning an out-of-range value (rule 3, acceptance 2)', () => {
    const bounds = { fallback: 50, min: 1, max: 100 }
    expect(intParam('10', bounds)).toBe(10)
    expect(intParam('100', bounds)).toBe(100)
    expect(intParam('101', bounds)).toBe(50)
    expect(intParam('0', bounds)).toBe(50)
    expect(intParam('-1', bounds)).toBe(50)
    expect(intParam('abc', bounds)).toBe(50)
    expect(intParam(null, bounds)).toBe(50)
  })

  it('never yields NaN or a non-finite number (rule 4, acceptance 3)', () => {
    const bounds = { fallback: 1, min: 1, max: 10 }
    for (const raw of ['Infinity', '-Infinity', 'NaN', '1e999', '']) {
      const value = intParam(raw, bounds)
      expect(Number.isFinite(value)).toBe(true)
      expect(canBindNaN(value)).toBe(false)
    }
    expect(usesBareNumber()).toBe(false)
  })
})
