/**
 * The numeral preference reaches the app formatters (LAN-006): format.ts reads
 * `language.numerals` from the settings store, so one stored value changes
 * numbers, minutes and dates together. The store reads localStorage, which is
 * stubbed here (node environment).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { formatAppDateTime, formatAppMinutes, formatAppNumber } from '@/lib/format'

const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
  ;(globalThis as unknown as { window: unknown }).window = {
    localStorage: { getItem: (k: string) => store.get(k) ?? null },
  }
})
afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window
})

const stored = (id: string, value: string) => store.set(id, JSON.stringify(value))
const d = new Date(2026, 0, 15, 9, 30)

describe('app formatters honor language.numerals', () => {
  it('default (auto) keeps Western digits in en and ar', () => {
    expect(formatAppNumber(1234)).toBe('1,234')
    expect(formatAppMinutes(95)).toBe('1:35')
    stored('language.locale', 'ar')
    expect(formatAppMinutes(95)).toBe('1:35')
  })

  it('arab switches numbers, minutes and dates to Arabic-Indic digits', () => {
    stored('language.numerals', 'arab')
    expect(formatAppNumber(1234)).toBe('١٬٢٣٤')
    expect(formatAppMinutes(95)).toBe('١:٣٥')
    expect(formatAppDateTime(d)).toContain('٢٠٢٦')
  })

  it('arab composes with the Hijri calendar and the ar locale', () => {
    stored('language.locale', 'ar')
    stored('language.calendar', 'hijri')
    stored('language.numerals', 'arab')
    expect(formatAppDateTime(d)).toBe('٢٦ رجب ١٤٤٧ هـ')
  })

  it('a corrupt stored value falls back to the default', () => {
    store.set('language.numerals', '"bogus"')
    expect(formatAppNumber(1234)).toBe('1,234')
  })
})
