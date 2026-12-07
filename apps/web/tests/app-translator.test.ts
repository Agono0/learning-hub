import { describe, expect, it } from 'vitest'
import { isolate } from '@learning-hub/core/i18n'
import { createAppTranslator } from '../src/lib/app-translator'

// An Arabic message wraps each filled value in a bidi isolate (FSI ... PDI) so a number stays
// intact inside right-to-left text. The expectations below carry those isolates on purpose: the
// numbers and separators are what these tests are about, the isolate is the translator's contract.
describe('createAppTranslator', () => {
  it('shares one translator per locale and numerals pair', () => {
    expect(createAppTranslator('ar', 'latn')).toBe(createAppTranslator('ar', 'latn'))
    expect(createAppTranslator('ar', 'latn')).not.toBe(createAppTranslator('ar', 'arab'))
  })

  it('keeps a year free of a separator and Latin by default in Arabic', () => {
    expect(createAppTranslator('ar', 'latn').t('nearby.devices.lastResult', { count: 2026 })).toBe(
      `${isolate('2026')} تغييرًا في آخر مزامنة`,
    )
  })

  it('switches digits only for the arab preference, never the separator style alone', () => {
    const out = createAppTranslator('ar', 'arab').t('nearby.devices.lastResult', { count: 2026 })
    expect(out).toBe(`${isolate('٢٠٢٦')} تغييرًا في آخر مزامنة`)
  })

  it('groups only when asked, with the grouping of the same numbering system', () => {
    const t = createAppTranslator('ar', 'arab', { grouping: true }).t
    expect(t('nearby.devices.lastResult', { count: 1290 })).toBe(
      `${isolate('١٬٢٩٠')} تغييرًا في آخر مزامنة`,
    )
  })

  it('takes a surface its own catalogs and still writes the chosen digits', () => {
    const tr = createAppTranslator('ar', 'arab', { catalogs: { ar: { k: 'عدد {n}' } } })
    expect(tr.t('k', { n: 5 })).toBe(`عدد ${isolate('٥')}`)
  })

  it('writes the reader\'s own digits when the preference is unset', () => {
    // The registry default is 'auto', so this is the state of a reader who never opened the setting.
    // It used to leave the option out, which wrote the number with String(): Latin digits inside an
    // Arabic sentence, beside Arabic-Indic dates from the same screen's formatter. One question, two
    // answers, and the wrong one in the sentence.
    for (const unset of ['auto', undefined]) {
      expect(createAppTranslator('ar', unset).t('nearby.devices.lastResult', { count: 2026 })).toBe(
        `${isolate('٢٠٢٦')} تغييرًا في آخر مزامنة`,
      )
    }
    // English is unchanged in kind: auto takes the locale's own system, which is Latin.
    expect(
      createAppTranslator('en', 'auto').t('nearby.devices.lastResult', { count: 2026 }),
    ).toContain('2026')
    // An explicit preference still wins over the locale.
    expect(
      createAppTranslator('ar', 'latn').t('nearby.devices.lastResult', { count: 2026 }),
    ).toContain('2026')
    // A plural block selects on the count and writes the count in the same digits.
    const catalogs = { ar: { p: '{n, plural, one {# صف} other {# صفوف}}' } }
    expect(createAppTranslator('ar', 'auto', { catalogs }).t('p', { n: 3 })).toContain('٣')
  })
})
