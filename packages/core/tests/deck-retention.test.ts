import { describe, expect, it } from 'vitest'
import {
  DECK_RETENTION_DEFAULT,
  DECK_RETENTION_MAX,
  DECK_RETENTION_MIN,
  resolveDeckRetention,
  validateDeckRetention,
} from '../src/deck-options/retention'

describe('validateDeckRetention (SCH-003.1)', () => {
  it('has the range 0.70 to 0.97 and the default 0.90', () => {
    expect(DECK_RETENTION_MIN).toBe(0.7)
    expect(DECK_RETENTION_MAX).toBe(0.97)
    expect(DECK_RETENTION_DEFAULT).toBe(0.9)
  })

  it('accepts a value inside the range with no warning', () => {
    expect(validateDeckRetention(0.9)).toEqual({ ok: true, value: 0.9, warning: null })
    expect(validateDeckRetention(0.85)).toEqual({ ok: true, value: 0.85, warning: null })
  })

  it('accepts text from a form box and trims it', () => {
    expect(validateDeckRetention(' 0.88 ')).toEqual({ ok: true, value: 0.88, warning: null })
  })

  it('rejects values below 0.70 and above 0.97 instead of clamping them', () => {
    expect(validateDeckRetention(0.69)).toEqual({ ok: false, error: 'out-of-range' })
    expect(validateDeckRetention(0.5)).toEqual({ ok: false, error: 'out-of-range' })
    expect(validateDeckRetention(0.971)).toEqual({ ok: false, error: 'out-of-range' })
    expect(validateDeckRetention(1)).toEqual({ ok: false, error: 'out-of-range' })
    expect(validateDeckRetention('0.2')).toEqual({ ok: false, error: 'out-of-range' })
  })

  it('carries a workload warning at the low end of the range', () => {
    expect(validateDeckRetention(0.7)).toEqual({
      ok: true,
      value: 0.7,
      warning: 'low-end-of-range',
    })
  })

  it('carries a workload warning at the high end of the range', () => {
    expect(validateDeckRetention(0.97)).toEqual({
      ok: true,
      value: 0.97,
      warning: 'high-end-of-range',
    })
  })

  it('stores to three decimal places', () => {
    expect(validateDeckRetention(0.9049)).toEqual({ ok: true, value: 0.905, warning: null })
    expect(validateDeckRetention(0.9051)).toEqual({ ok: true, value: 0.905, warning: null })
    // 0.9996 rounds up past the top of the range and is then rejected.
    expect(validateDeckRetention(0.9996)).toEqual({ ok: false, error: 'out-of-range' })
    // 0.6996 rounds to 0.700, the bottom of the range, so it is accepted with the warning.
    expect(validateDeckRetention(0.6996)).toEqual({
      ok: true,
      value: 0.7,
      warning: 'low-end-of-range',
    })
  })

  it('rejects blank, non-numeric and non-finite input', () => {
    expect(validateDeckRetention('')).toEqual({ ok: false, error: 'not-a-number' })
    expect(validateDeckRetention('   ')).toEqual({ ok: false, error: 'not-a-number' })
    expect(validateDeckRetention('abc')).toEqual({ ok: false, error: 'not-a-number' })
    expect(validateDeckRetention(NaN)).toEqual({ ok: false, error: 'not-a-number' })
    expect(validateDeckRetention(Infinity)).toEqual({ ok: false, error: 'not-a-number' })
    expect(validateDeckRetention(null)).toEqual({ ok: false, error: 'not-a-number' })
    expect(validateDeckRetention(undefined)).toEqual({ ok: false, error: 'not-a-number' })
    expect(validateDeckRetention({ value: 0.9 })).toEqual({ ok: false, error: 'not-a-number' })
  })
})

describe('resolveDeckRetention (SCH-003.1)', () => {
  it('uses the deck value when the deck sets one', () => {
    expect(resolveDeckRetention(0.85, 0.9)).toEqual({
      value: 0.85,
      source: 'deck',
      invalidDeckValue: false,
    })
  })

  it('inherits the global value when the deck value is null', () => {
    expect(resolveDeckRetention(null, 0.93)).toEqual({
      value: 0.93,
      source: 'global',
      invalidDeckValue: false,
    })
    expect(resolveDeckRetention(undefined, 0.93)).toEqual({
      value: 0.93,
      source: 'global',
      invalidDeckValue: false,
    })
  })

  it('falls back to the default when neither is set', () => {
    expect(resolveDeckRetention(null, null)).toEqual({
      value: 0.9,
      source: 'default',
      invalidDeckValue: false,
    })
  })

  it('signals an invalid stored deck value and falls back to the global value', () => {
    expect(resolveDeckRetention(0.5, 0.92)).toEqual({
      value: 0.92,
      source: 'global',
      invalidDeckValue: true,
    })
  })

  it('signals an invalid stored deck value and falls back to the default when no global is set', () => {
    expect(resolveDeckRetention(0.5, null)).toEqual({
      value: 0.9,
      source: 'default',
      invalidDeckValue: true,
    })
  })

  it('signals a non-numeric stored deck value, not only an out-of-range one', () => {
    expect(resolveDeckRetention(Number.NaN, 0.93)).toEqual({
      value: 0.93,
      source: 'global',
      invalidDeckValue: true,
    })
  })

  it('does not signal an invalid deck value when the deck is simply unset', () => {
    expect(resolveDeckRetention(null, 0.5).invalidDeckValue).toBe(false)
  })

  it('treats a stored range end as a deck value', () => {
    expect(resolveDeckRetention(0.97, 0.9)).toEqual({
      value: 0.97,
      source: 'deck',
      invalidDeckValue: false,
    })
  })
})
