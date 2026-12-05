import { describe, expect, it } from 'vitest'
import { guessesId, ID_PARAM, readIdParam, requiresSuspense } from '../src/platform-id-param'

describe('PLAT-994 positive-integer id param', () => {
  it('acceptance 3: a positive integer selects that entity', () => {
    expect(readIdParam('42')).toBe(42)
  })

  it('acceptance 1: zero, negatives and non-numeric behave as no selection', () => {
    expect(readIdParam('0')).toBeNull()
    expect(readIdParam('-3')).toBeNull()
    expect(readIdParam('abc')).toBeNull()
  })

  it('rule 2: absent and empty parameters are no selection', () => {
    expect(readIdParam(null)).toBeNull()
    expect(readIdParam(undefined)).toBeNull()
    expect(readIdParam('')).toBeNull()
  })

  it('rule 2: a decimal value is not an integer id', () => {
    expect(readIdParam('4.5')).toBeNull()
    // Parity with the shipped hook, which reads the numeric value: 42.0 is the integer 42.
    expect(readIdParam('42.0')).toBe(42)
  })

  it('rule 1: the parameter name is the one pages use', () => {
    expect(ID_PARAM).toBe('id')
  })

  it('rule 3: consumers need a Suspense boundary', () => {
    expect(requiresSuspense()).toBe(true)
  })

  it('rule 4: no valid selection never guesses an id', () => {
    expect(guessesId()).toBe(false)
  })
})
