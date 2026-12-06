import { describe, expect, it } from 'vitest'
import {
  evaluateFormulaText,
  type FormulaContext,
  type FormulaValue,
} from '../../src/databases/formula/index'

// Golden tests for the number functions in spec 03.06 (FN-025, FN-028, FN-034, FN-037,
// FN-038, FN-039, FN-040). Each expectation is an edge case written in the spec.

function context(): FormulaContext {
  const now = Date.parse('2026-10-31T23:30:00Z')
  return {
    row: { id: 'row-1', title: 'Row', values: {}, createdAt: now, updatedAt: now },
    properties: [],
    now,
    timeZone: 'Africa/Cairo',
    weekStart: 'monday',
  }
}

function valueOf(text: string): FormulaValue {
  const result = evaluateFormulaText(text, context())
  if (!result.ok)
    throw new Error(
      `expected a value for ${text}, got ${result.error.label}: ${result.error.message}`,
    )
  return result.value
}

function errorOf(text: string): string {
  const result = evaluateFormulaText(text, context())
  if (result.ok) throw new Error(`expected an error for ${text}, got ${String(result.value)}`)
  return result.error.label
}

describe('roundEven (FN-025)', () => {
  it('rounds exact halves to the even neighbour', () => {
    expect(valueOf('roundEven(2.5)')).toBe(2)
    expect(valueOf('roundEven(3.5)')).toBe(4)
    expect(valueOf('roundEven(4.5)')).toBe(4)
  })

  it('treats negative halves the same way', () => {
    expect(valueOf('roundEven(-2.5)')).toBe(-2)
    expect(valueOf('roundEven(-3.5)')).toBe(-4)
  })

  it('leaves non-halves to ordinary rounding', () => {
    expect(valueOf('roundEven(2.4)')).toBe(2)
    expect(valueOf('roundEven(2.6)')).toBe(3)
  })

  it('takes decimal places and ignores binary artifacts at the half', () => {
    expect(valueOf('roundEven(2.345, 2)')).toBe(2.34)
    expect(valueOf('roundEven(2.355, 2)')).toBe(2.36)
    expect(valueOf('roundEven(10, 1)')).toBe(10)
  })

  it('never returns negative zero', () => {
    expect(Object.is(valueOf('roundEven(-0.4)') as number, 0)).toBe(true)
  })
})

describe('trunc (FN-028)', () => {
  it('removes the fractional part toward zero', () => {
    expect(valueOf('trunc(-1.9)')).toBe(-1)
    expect(valueOf('trunc(1.9)')).toBe(1)
  })

  it('returns zero, not negative zero, for small negatives', () => {
    expect(Object.is(valueOf('trunc(-0.5)') as number, 0)).toBe(true)
  })
})

describe('mod (FN-034)', () => {
  it('takes the sign of the divisor', () => {
    expect(valueOf('mod(-1, 5)')).toBe(4)
    expect(valueOf('mod(5, -3)')).toBe(-1)
    expect(valueOf('mod(-5, -3)')).toBe(-2)
  })

  it('keeps the positive remainder for positive operands', () => {
    expect(valueOf('mod(7, 3)')).toBe(1)
    expect(valueOf('mod(6, 3)')).toBe(0)
  })

  it('refuses a zero divisor', () => {
    expect(errorOf('mod(4, 0)')).toBe('#VALUE')
  })
})

describe('log (FN-037)', () => {
  it('is the natural log by default', () => {
    expect(valueOf('log(1)')).toBe(0)
    expect(valueOf('log(1)')).toBe(Math.log(1))
  })

  it('uses exact results for bases 10 and 2', () => {
    expect(valueOf('log(1000, 10)')).toBe(3)
    expect(valueOf('log(8, 2)')).toBe(3)
  })

  it('removes the division artifact for other bases', () => {
    expect(valueOf('log(81, 3)')).toBe(4)
  })

  it('refuses zero and negative inputs', () => {
    expect(errorOf('log(0)')).toBe('#VALUE')
    expect(errorOf('log(-2)')).toBe('#VALUE')
  })

  it('refuses a base of zero, a negative base or a base of one', () => {
    expect(errorOf('log(8, 0)')).toBe('#VALUE')
    expect(errorOf('log(8, -2)')).toBe('#VALUE')
    expect(errorOf('log(8, 1)')).toBe('#VALUE')
  })
})

describe('clamp (FN-038)', () => {
  it('limits the value to the range', () => {
    expect(valueOf('clamp(5, 0, 10)')).toBe(5)
    expect(valueOf('clamp(-3, 0, 10)')).toBe(0)
    expect(valueOf('clamp(12, 0, 10)')).toBe(10)
  })

  it('accepts equal bounds', () => {
    expect(valueOf('clamp(7, 4, 4)')).toBe(4)
  })

  it('refuses a low bound above the high bound', () => {
    expect(errorOf('clamp(1, 10, 0)')).toBe('#VALUE')
  })
})

describe('sign (FN-039)', () => {
  it('returns -1, 0 or 1', () => {
    expect(valueOf('sign(-12.5)')).toBe(-1)
    expect(valueOf('sign(0)')).toBe(0)
    expect(valueOf('sign(0.001)')).toBe(1)
  })

  it('returns zero, not negative zero, for negative zero', () => {
    expect(Object.is(valueOf('sign(-0)') as number, 0)).toBe(true)
  })
})

describe('percent (FN-040)', () => {
  it('is part over whole times one hundred', () => {
    expect(valueOf('percent(1, 4)')).toBe(25)
    expect(valueOf('percent(7, 10)')).toBe(70)
  })

  it('returns null, not an error, when the whole is zero', () => {
    expect(valueOf('percent(3, 0)')).toBeNull()
  })
})
