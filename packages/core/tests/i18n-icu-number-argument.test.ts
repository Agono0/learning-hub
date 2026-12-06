/**
 * An ICU number argument (`{x, number}`) reaches the app formatter through the translator.
 *
 * The message renderer in `./plural` has written numbers through the app formatter since the
 * numerals preference landed (FMT-007, LAN-006), but `createTranslator` only took that path for a
 * template `hasPlural` recognised, and that regex wants a third comma (`{n, number, 1}`). A
 * template rewritten from `{usedUnit}` to the ICU form `{used, number}` - the form that lets a
 * catalog hold a quantity without a literal digit - therefore fell to the flat path, whose
 * `{name}` regex does not match it, and the reader saw the placeholder text itself.
 *
 * These cases are the whole path a settings panel takes: `createTranslator` with the stored
 * `language.numerals` preference, which is exactly what apps/web's `createAppTranslator` passes
 * it. The message below is the reported shape (`Storage{used, number} GB of {total, number} GB
 * used`), in Arabic, because the digits are the point.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { ar as L6_AR } from '../src/i18n/catalogs/lanes/l6-learning-capture.ar'

/** Arabic isolates every interpolated value by default (LAN-003 rule 2), so numbers sit in FSI/PDI. */
const iso = (text: string) => `\u2068${text}\u2069`

// `k.plain` is the fixture key the keys-used baseline already lists: a test that names its own key
// must not grow that list.
const STORAGE = {
  en: { 'k.plain': 'Storage {used, number} GB of {total, number} GB used' },
  ar: {
    'k.plain': 'التخزين {used, number} غيغابايت من {total, number} غيغابايت مستخدم',
  },
}

describe('an ICU number argument renders as a number, not as the placeholder', () => {
  it('writes the Arabic-Indic digits the stored preference asks for', () => {
    const t = createTranslator('ar', STORAGE, { numerals: 'arab' })
    expect(t.t('k.plain', { used: 3.5, total: 64 })).toBe(
      `التخزين ${iso('٣٫٥')} غيغابايت من ${iso('٦٤')} غيغابايت مستخدم`,
    )
  })

  it('writes Latin digits when the reader chose latn', () => {
    const t = createTranslator('ar', STORAGE, { numerals: 'latn' })
    expect(t.t('k.plain', { used: 3.5, total: 64 })).toBe(
      `التخزين ${iso('3.5')} غيغابايت من ${iso('64')} غيغابايت مستخدم`,
    )
  })

  it('leaves a reader who never set the preference exactly as it was: String(), no grouping', () => {
    const t = createTranslator('en', STORAGE)
    expect(t.t('k.plain', { used: 5000, total: 9000 })).toBe('Storage 5000 GB of 9000 GB used')
    // The same message with a preference set is a quantity: the formatter groups it.
    const grouped = createTranslator('en', STORAGE, { numerals: 'latn' })
    expect(grouped.t('k.plain', { used: 5000, total: 9000 })).toBe(
      'Storage 5,000 GB of 9,000 GB used',
    )
  })

  it('keeps a plain argument beside a number argument', () => {
    const catalog = {
      ar: { line: 'المساحة {name}: {used, number} من {total, number}' },
    }
    const t = createTranslator('ar', catalog, { numerals: 'arab' })
    expect(t.t('line', { name: 'Drive', used: 2, total: 10 })).toBe(
      `المساحة ${iso('Drive')}: ${iso('٢')} من ${iso('١٠')}`,
    )
  })

  it('formats the fixed-decimal form as well', () => {
    const catalog = { ar: { rate: '{n, number, 1} في الدقيقة' } }
    const t = createTranslator('ar', catalog, { numerals: 'arab' })
    expect(t.t('rate', { n: 7.25 })).toBe(`${iso('٧٫٣')} في الدقيقة`)
  })

  it('fails loudly when the call site hands it something that is not a number', () => {
    // A pre-formatted string ("3.5") cannot be written by the formatter, and printing the
    // placeholder instead would hide the call site's mistake behind a message that looks
    // translated (FMT-004 rule 3). The key names where to look.
    const t = createTranslator('en', STORAGE, { numerals: 'latn' })
    expect(() => t.t('k.plain', { used: '3.5' as unknown as number, total: 64 })).toThrow(
      /in key k\.plain/,
    )
  })
})

/**
 * The reader toolbar's two settings readouts. They printed the value beside the label with
 * `toFixed` and a bare number, outside the translator, so the only number on the button was Latin
 * in every locale.
 */
describe('the reading toolbar readouts follow the numerals preference', () => {
  it('writes the line spacing to one place and the line width as a whole number', () => {
    const arabic = createTranslator('ar', { ar: L6_AR }, { numerals: 'arab' })
    expect(arabic.t('l6.epub.lineHeight', { value: 1.6 })).toContain('١٫٦')
    expect(arabic.t('l6.epub.measure', { value: 60 })).toContain('٦٠')

    const latin = createTranslator('ar', { ar: L6_AR }, { numerals: 'latn' })
    expect(latin.t('l6.epub.lineHeight', { value: 1.6 })).toContain('1.6')
    expect(latin.t('l6.epub.measure', { value: 60 })).toContain('60')
  })
})
