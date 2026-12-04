import { describe, expect, it } from 'vitest'
import { createTranslator, validateMessage } from '../src/i18n'
import { stripIsolates } from '../src/i18n/isolate'
import { en } from '../src/i18n/catalogs/lanes/l8d-platform'
import { ar } from '../src/i18n/catalogs/lanes/l8d-platform.ar'

describe('L8d platform catalog (intake counts)', () => {
  it('has the same keys in both locales and no key falls back to itself', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    const tr = createTranslator('ar')
    for (const key of Object.keys(en)) expect(tr.t(key)).not.toBe(key)
  })

  it('reads "1 time" in English, never "1 times"', () => {
    const tr = createTranslator('en')
    expect(tr.t('platform.intake.count', { count: 1 })).toBe('1 time')
    expect(tr.t('platform.intake.count', { count: 0 })).toBe('0 times')
    expect(tr.t('platform.intake.count', { count: 12 })).toBe('12 times')
  })

  it('picks the Arabic case for the count, including the dual', () => {
    const tr = createTranslator('ar')
    expect(tr.t('platform.intake.count', { count: 1 })).toBe('مرة واحدة')
    expect(tr.t('platform.intake.count', { count: 2 })).toBe('مرتان')
    // The counted number is bidi-isolated in Arabic (LAN-003 rule 2), so the
    // case is read through stripIsolates; the isolates themselves are pinned in
    // tests/i18n-bidi-isolation.test.ts.
    expect(stripIsolates(tr.t('platform.intake.count', { count: 5 }))).toBe('5 مرات')
    expect(stripIsolates(tr.t('platform.intake.count', { count: 11 }))).toBe('11 مرةً')
  })

  it('declares every Arabic plural case the validator requires', () => {
    expect(validateMessage('ar', ar['platform.intake.count']!)).toEqual([])
    expect(validateMessage('en', en['platform.intake.count']!)).toEqual([])
  })
})
