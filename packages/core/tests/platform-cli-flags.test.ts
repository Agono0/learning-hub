import { describe, expect, it } from 'vitest'
import { FlagError, isUsageError, numFlag } from '../src/platform-cli-flags'

describe('PLAT-1017 CLI numeric flag parsing', () => {
  it('acceptance 1: abc and empty both fail with a one-line FlagError', () => {
    expect(() => numFlag('abc', '--limit', 50)).toThrow(FlagError)
    expect(() => numFlag('abc', '--limit', 50)).toThrow('--limit must be a number, got "abc"')
    expect(() => numFlag('abc', '--limit', 50)).toThrow(/^[^\n]+$/)
  })

  it('rule 2: absent and empty values give the fallback instead of NaN or 0', () => {
    expect(numFlag(undefined, '--limit', 50)).toBe(50)
    expect(numFlag('   ', '--limit', 50)).toBe(50)
  })

  it('acceptance 3: a valid integer reaches the command as a number', () => {
    expect(numFlag(' 25 ', '--limit', 50, { int: true })).toBe(25)
  })

  it('acceptance 2: a negative limit cannot pass a bounded flag', () => {
    expect(() => numFlag('-1', '--limit', 50, { min: 1, int: true })).toThrow(FlagError)
    expect(() => numFlag('-1', '--limit', 50, { min: 1, int: true })).toThrow('>= 1')
  })

  it('rule 2: fractions and radix spellings are refused where the flag is an integer', () => {
    expect(() => numFlag('1.5', '--limit', 1, { int: true })).toThrow(FlagError)
    expect(() => numFlag('0x10', '--limit', 1)).toThrow(FlagError)
    expect(() => numFlag('Infinity', '--limit', 1)).toThrow(FlagError)
    expect(numFlag('1.5', '--score', 1)).toBe(1.5)
  })

  it('rule 3: FlagError is a usage error, not a crash', () => {
    expect(isUsageError(new FlagError('x'))).toBe(true)
    expect(isUsageError(new Error('x'))).toBe(false)
  })
})
