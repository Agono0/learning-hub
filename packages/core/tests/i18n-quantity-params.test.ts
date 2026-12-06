/**
 * Two sentences that name their own numbers now get them from a definition, not from the catalog
 * (#3947): the weekly template's hour and weekday hints, and the clock-format row's description and
 * two option labels.
 *
 * A digit written into a catalog value cannot follow the reader's numerals, so an Arabic page showed
 * "12 ساعة" in Latin digits whatever the reader had chosen. Each sentence carries a placeholder, the
 * definition carries the values, and the translator formats them like every other number on screen.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { en as l7En } from '../src/i18n/catalogs/lanes/l7-forms-export'
import { ar as l7Ar } from '../src/i18n/catalogs/lanes/l7-forms-export.ar'
import { en as l3En } from '../src/i18n/catalogs/lanes/l3-designer-settings'
import { ar as l3Ar } from '../src/i18n/catalogs/lanes/l3-designer-settings.ar'
import { RULE_TEMPLATES } from '../src/automations/templates'
import { L3_SETTING_DEFS, optionKey } from '../src/settings/l3-definitions'
import { settingOptionParams } from '../src/settings/registry'

const en = { ...l7En, ...l3En }
const ar = { ...l7Ar, ...l3Ar }

const translator = (locale: 'en' | 'ar', numerals: string) =>
  createTranslator(locale, { en, ar }, { numerals })

/** Bidi isolates around a value are invisible, and not part of the sentence. */
const plain = (text: string): string => text.replace(/[\u2066-\u2069\u200e\u200f\u061c]/g, '')

const HINT_KEYS = ['l7.templates.weekly.hour.hint', 'l7.templates.weekly.weekday.hint']
const FORMAT_KEYS = [
  'settings.calendar.timeFormat.description',
  'settings.calendar.timeFormat.option.12h',
  'settings.calendar.timeFormat.option.24h',
]

describe('the weekly template hints', () => {
  const weekly = RULE_TEMPLATES.find((t) => t.id === 'weekly-review')
  const placeholder = (key: string) => weekly?.placeholders.find((p) => p.key === key)

  it('carry the values their sentence names', () => {
    expect(placeholder('hour')?.hintParams).toEqual({ min: 0, max: 23 })
    expect(placeholder('weekday')?.hintParams).toEqual({ first: 0, last: 6 })
  })

  it('write those values in the reader numerals', () => {
    const arab = translator('ar', 'arab')
    expect(plain(arab.t('l7.templates.weekly.hour.hint', { min: 0, max: 23 }))).toBe(
      'من ٠ إلى ٢٣، بتوقيتك.',
    )
    expect(plain(arab.t('l7.templates.weekly.weekday.hint', { first: 0, last: 6 }))).toBe(
      '٠ هو الأحد، و٦ هو السبت.',
    )
    const latin = translator('en', 'latn')
    expect(latin.t('l7.templates.weekly.hour.hint', { min: 0, max: 23 })).toBe(
      'From 0 to 23, in your timezone.',
    )
  })
})

describe('the clock-format row', () => {
  const def = L3_SETTING_DEFS.find((d) => d.id === 'calendar.time-format')

  it('carries the two clock conventions', () => {
    expect(def?.descriptionParams).toEqual({ first: 12, second: 24 })
    expect(settingOptionParams(def ?? {}, '12h')).toEqual({ hours: 12 })
    expect(settingOptionParams(def ?? {}, '24h')).toEqual({ hours: 24 })
    expect(settingOptionParams(def ?? {}, 'auto')).toBeUndefined()
  })

  it('writes them in the reader numerals', () => {
    const arab = translator('ar', 'arab')
    expect(plain(arab.t(optionKey(def!, '12h'), settingOptionParams(def!, '12h')))).toBe('١٢ ساعة')
    expect(plain(arab.t(optionKey(def!, '24h'), settingOptionParams(def!, '24h')))).toBe('٢٤ ساعة')
    expect(plain(arab.t(def!.descriptionKey, def!.descriptionParams))).toBe(
      'نظام ١٢ أو ٢٤ ساعة أينما ظهر وقت اليوم.',
    )
    const latin = translator('en', 'latn')
    expect(latin.t(optionKey(def!, '12h'), settingOptionParams(def!, '12h'))).toBe('12 hour')
  })
})

describe('no catalog value carries a digit of its own', () => {
  it.each([...HINT_KEYS, ...FORMAT_KEYS])('%s', (key) => {
    for (const catalog of [en, ar]) {
      expect(catalog[key]).toBeDefined()
      expect(catalog[key]).not.toMatch(/[0-9\u0660-\u0669\u06f0-\u06f9]/)
    }
  })
})
