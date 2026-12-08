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
import { ar as S4_STUDIOS_AR } from '../src/i18n/catalogs/lanes/s4-ar-studios.ar'
import { ar as L3_AR } from '../src/i18n/catalogs/lanes/l3-designer-settings.ar'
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

  it('leaves the figure out when the call site hands it something that is not a number', () => {
    // A pre-formatted string ("3.5") cannot be written by the formatter. It used to throw, and a
    // throw during render blanked the Arabic page while English rendered the same payload (#5891),
    // so the figure is dropped and the rest of the sentence stands.
    const t = createTranslator('en', STORAGE, { numerals: 'latn' })
    const out = t.t('k.plain', { used: '3.5' as unknown as number, total: 64 })
    expect(out).not.toMatch(/3\.5|NaN|\{used\}/)
    expect(out.trim().length).toBeGreaterThan(0)
  })
})

/**
 * The same path, on the two quantity messages `l3-designer-settings` paints on the settings
 * surface. Both used to reach the translator as a pre-formatted string (`toFixed(2)`), which the
 * formatter never touches, so an Arabic reader who chose Arabic-Indic digits saw the one Latin
 * number on the panel. The catalog now carries the decimals and the call site passes the number.
 */
describe('a lane quantity follows the stored numerals preference', () => {
  const arabic = createTranslator('ar', { ar: L3_AR }, { numerals: 'arab' })
  const latin = createTranslator('ar', { ar: L3_AR }, { numerals: 'latn' })

  it('writes an accent contrast ratio to two places, in the reader digits', () => {
    const passed = arabic.t('settings.appearance.accent.passes', { ratio: 4.51 })
    expect(passed).toContain('٤٫٥١')
    expect(passed).not.toContain('4.51')

    const failed = arabic.t('settings.appearance.accent.fails', {
      surface: arabic.t('settings.appearance.accent.surface.light'),
      ratio: 3.1,
      required: 4.5,
    })
    expect(failed).toContain('٣٫١')
    expect(failed).toContain('٤٫٥')
    expect(failed).not.toContain('3.1')
    expect(failed).not.toContain('4.5')
  })

  it('writes the same ratio in Latin digits when the reader chose latn', () => {
    const passed = latin.t('settings.appearance.accent.passes', { ratio: 4.51 })
    expect(passed).toContain('4.51')
    expect(passed).not.toContain('٤')
  })

  it('writes a diagnostics size to one place', () => {
    const kb = arabic.t('settings.diagnostics.sizeKb', { size: 1.5 })
    expect(kb).toContain('١٫٥')
    expect(kb).not.toContain('1.5')
  })

  it('renders the sentence without the figure instead of a Latin number', () => {
    // The throw this used to assert is gone (#5891): the Arabic page must not blank because one
    // figure could not be written.
    const out = arabic.t('settings.appearance.accent.passes', {
      ratio: '4.51' as unknown as number,
    })
    expect(out).not.toMatch(/4\.51|NaN|\{ratio\}/)
    expect(out.trim().length).toBeGreaterThan(0)
  })
})

/**
 * The audio-commute pause countdown. It was `(ms / 1000).toFixed(1)` printed straight into the
 * dial, so the one figure the learner watches during a pause was Latin in every locale.
 */
describe('the pause countdown follows the numerals preference', () => {
  it('writes the remaining seconds to one place, with the Arabic unit', () => {
    const arabic = createTranslator('ar', { ar: S4_STUDIOS_AR }, { numerals: 'arab' })
    expect(arabic.t('s4l.audio-commute.pauseCountdown', { seconds: 2.4 })).toContain('٢٫٤')

    const latin = createTranslator('ar', { ar: S4_STUDIOS_AR }, { numerals: 'latn' })
    expect(latin.t('s4l.audio-commute.pauseCountdown', { seconds: 2.4 })).toContain('2.4')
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
