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
  en: { 'k.count': 'Files credited: {count}' },
  ar: { 'k.count': 'الملفات المعتمدة: {count}' },
}

describe('translator numerals', () => {
  it('writes Arabic-Indic digits when the reader asked for them', () => {
    const t = createTranslator('ar', catalogs, { numerals: 'arab' })
    expect(t.t('k.count', { count: 82 })).toContain('٨٢')
    expect(t.t('k.count', { count: 82 })).not.toContain('82')
  })

  it('writes Latin digits when the reader asked for them', () => {
    const t = createTranslator('ar', catalogs, { numerals: 'latn' })
    expect(t.t('k.count', { count: 82 })).toContain('82')
    expect(t.t('k.count', { count: 82 })).not.toContain('٨٢')
  })

  // The registry default is 'auto'. On the one Arabic screen this product ships, 'auto' means
  // Arabic-Indic digits: a reader who never opened the setting still gets `٨٢`, and an explicit
  // `latn` above still wins. This test used to assert the opposite, because 'auto' fell through to
  // String() and left every plain `{n}` hole Latin.
  it('writes the Arabic screen its own digits when no preference is set', () => {
    const t = createTranslator('ar', catalogs)
    expect(t.t('k.count', { count: 82 })).toContain('٨٢')
    expect(t.t('k.count', { count: 82 })).not.toContain('82')
  })

  it('still writes Latin digits on an English screen with no preference', () => {
    const t = createTranslator('en', catalogs)
    expect(t.t('k.count', { count: 82 })).toContain('82')
  })
})
