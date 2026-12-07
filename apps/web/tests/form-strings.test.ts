/**
 * The published form page's copy now lives in the `l29-published-form` lane. These assertions read
 * the strings a respondent actually sees, in both languages, rather than checking that keys exist:
 * a key with no reader is how the review setup screen stayed English.
 */
import { describe, expect, it } from 'vitest'
import { FORM_STRINGS, formStrings, resolveFormLanguage, type FormStrings } from '@/lib/form-strings'

const ARABIC = /[\u0600-\u06FF]/

/** Every string a member produces, called with arguments that fit any of its shapes. */
function call(fn: (a?: unknown, b?: unknown, c?: unknown) => unknown): string {
  const shapes: unknown[][] = [
    [3, 5, ['image/png']],
    [['image/png'], 3, 5],
    ['a name', 3, 5],
    [3],
  ]
  for (const args of shapes) {
    try {
      const value = fn(...(args as [never, never, never]))
      if (typeof value === 'string' && value.length > 0) return value
    } catch {
      // The next shape fits a member with a different signature.
    }
  }
  throw new Error('a member produced no string in any argument shape')
}

function painted(s: FormStrings): string[] {
  const out: string[] = []
  for (const value of Object.values(s)) {
    if (typeof value === 'string') out.push(value)
    else if (typeof value === 'function') out.push(call(value as never))
    else if (value && typeof value === 'object')
      for (const inner of Object.values(value))
        out.push(typeof inner === 'string' ? inner : call(inner as never))
  }
  return out
}

describe('the published form page copy', () => {
  it('paints Arabic words in Arabic, not keys and not English', () => {
    const ar = formStrings('ar')
    expect(ar.loading).toMatch(ARABIC)
    expect(ar.send).toMatch(ARABIC)
    expect(ar.send).not.toBe(formStrings('en').send)
    expect(ar.timedExpired).toMatch(ARABIC)
    expect(ar.refusal.empty).toMatch(ARABIC)
  })

  it('resolves every member in both languages', () => {
    for (const lang of ['en', 'ar'] as const) {
      for (const value of painted(FORM_STRINGS[lang])) {
        expect(value, `${lang}: ${value}`).not.toMatch(/^form\./)
        expect(value.length).toBeGreaterThan(0)
      }
    }
  })

  it('selects the Arabic categories a count needs', () => {
    const ar = formStrings('ar')
    const one = ar.errorsToFix(1)
    const few = ar.errorsToFix(3)
    const many = ar.errorsToFix(11)
    expect(one).not.toBe(few)
    expect(few).not.toBe(many)
    expect(one).toMatch(ARABIC)
    expect(many).toContain('١١')
  })

  it('keeps the reader digits: Arabic-Indic in Arabic, Latin in English', () => {
    expect(formStrings('ar').num(1234)).toContain('١')
    expect(formStrings('en').num(1234)).toContain('1')
    expect(formStrings('ar').ratingPoint(3, 5)).toContain('٣')
  })

  it('names the size units in the reader language', () => {
    expect(formStrings('ar').bytes(2048)).toContain('كيلوبايت')
    expect(formStrings('en').bytes(2048)).toContain('KB')
  })

  it('keeps the visitor language: the form first, then the link override', () => {
    expect(resolveFormLanguage('ar', null)).toBe('ar')
    expect(resolveFormLanguage('ar', 'en')).toBe('en')
    expect(resolveFormLanguage('en', 'ar-EG')).toBe('ar')
    expect(resolveFormLanguage('ar', 'fr')).toBe('ar')
  })
})
