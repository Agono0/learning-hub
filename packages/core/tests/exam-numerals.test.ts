import { describe, expect, it } from 'vitest'
import {
  displayExamDigits,
  formatExamNumber,
  resolveExamNumerals,
  storedExamNumber,
} from '../src/exam-sim/numerals'

describe('the exam digit family (ARE-065 rule 1)', () => {
  it('lets the profile pin a family over the learner setting', () => {
    expect(resolveExamNumerals({ profileOverride: 'arab', userPreference: 'latn' })).toBe('arab')
    expect(resolveExamNumerals({ profileOverride: 'latn', userPreference: 'arab' })).toBe('latn')
  })

  it('falls back to the learner setting, then the locale', () => {
    expect(resolveExamNumerals({ userPreference: 'arab' })).toBe('arab')
    expect(resolveExamNumerals({ locale: 'en' })).toBe('latn')
    expect(resolveExamNumerals({})).toBe('latn')
  })
})

describe('formatting an exam number (ARE-065 rules 2 and 3)', () => {
  it('uses the separator of each family', () => {
    expect(formatExamNumber(1234.5, 'latn')).toBe('1,234.5')
    expect(formatExamNumber(1234.5, 'arab')).toBe('١٬٢٣٤٫٥')
  })

  it('groups thousands in both families', () => {
    expect(formatExamNumber(1000, 'latn')).toBe('1,000')
    expect(formatExamNumber(1000, 'arab')).toBe('١٬٠٠٠')
    expect(formatExamNumber(999, 'arab')).toBe('٩٩٩')
  })

  it('keeps a score readable at fixed decimals', () => {
    expect(formatExamNumber(72.5, 'arab', { decimals: 2 })).toBe('٧٢٫٥٠')
    expect(formatExamNumber(72.5, 'latn', { decimals: 2 })).toBe('72.50')
  })

  it('handles negatives and non-finite input', () => {
    expect(formatExamNumber(-42, 'latn')).toBe('-42')
    expect(formatExamNumber(-1234, 'arab')).toBe('-١٬٢٣٤')
    expect(formatExamNumber(Number.NaN, 'latn')).toBe('0')
  })

  it('converts digits inside a label without touching letters', () => {
    expect(displayExamDigits('Question 12 of 40', 'arab')).toBe('Question ١٢ of ٤٠')
    expect(displayExamDigits('Question 12 of 40', 'latn')).toBe('Question 12 of 40')
    expect(displayExamDigits('1,250 marks', 'arab')).toBe('١٬٢٥٠ marks')
  })
})

describe('what gets stored (ARE-065 rule 2)', () => {
  it('stores Western digits whatever the display family is', () => {
    expect(storedExamNumber('١٢٣٤٫٥')).toBe('1234.5')
    expect(storedExamNumber(' 42 ')).toBe('42')
  })

  it('round-trips a formatted Arabic score back to the stored value', () => {
    const shown = formatExamNumber(87.5, 'arab')
    expect(shown).toBe('٨٧٫٥')
    expect(storedExamNumber(shown)).toBe('87.5')
  })
})
