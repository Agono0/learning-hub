/**
 * The translator writes a number argument in the reader's numerals.
 *
 * Every `t('…', { count })` in the app depends on this: a count handed to a message as a number is
 * formatted by the message layer, not by the call site, so the numeral preference lives or dies
 * here. The gate over formatter calls (`check:numbers`) cannot see those numbers - they are data,
 * not calls - which is why this is a test and not another rule.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'

const catalogs = {
  en: { 'test.count': 'Files credited: {count}' },
  ar: { 'test.count': 'الملفات المعتمدة: {count}' },
}

describe('translator numerals', () => {
  it('writes Arabic-Indic digits when the reader asked for them', () => {
    const t = createTranslator('ar', catalogs, { numerals: 'arab' })
    expect(t.t('test.count', { count: 82 })).toContain('٨٢')
    expect(t.t('test.count', { count: 82 })).not.toContain('82')
  })

  it('writes Latin digits when the reader asked for them', () => {
    const t = createTranslator('ar', catalogs, { numerals: 'latn' })
    expect(t.t('test.count', { count: 82 })).toContain('82')
    expect(t.t('test.count', { count: 82 })).not.toContain('٨٢')
  })

  it('leaves the digits as they were when no preference is set', () => {
    const t = createTranslator('ar', catalogs)
    expect(t.t('test.count', { count: 82 })).toContain('82')
  })
})
