/**
 * The two course counts reach the message, not the label (#5866).
 *
 * `l9.sub.remaining` and `l9.grade.rows` were bare unit labels: the component printed the number
 * and glued the label after it, so no plural block could exist and Arabic had one fixed form for
 * every count. Both are ICU plurals now and both call sites pass `{ n }`.
 *
 * These pin what a reader meets: English singular and plural, and the Arabic categories a count of
 * 1, 2, 3-10 and 11+ each take, which a single form cannot cover.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator, ensureCatalog } from '@learning-hub/core/i18n/index'

describe('the remaining-characters count', () => {
  it('inflects in English', () => {
    const t = createTranslator('en').t
    expect(t('l9.sub.remaining', { n: 1 })).toBe('1 character left')
    expect(t('l9.sub.remaining', { n: 3 })).toBe('3 characters left')
    expect(t('l9.sub.remaining', { n: 20_000 })).toBe('20000 characters left')
  })

  it('uses the Arabic forms for one, two, a few and many', async () => {
    await ensureCatalog('ar')
    const t = createTranslator('ar').t
    expect(t('l9.sub.remaining', { n: 1 })).toBe('حرف واحد فاضل')
    expect(t('l9.sub.remaining', { n: 2 })).toBe('حرفين فاضلين')
    expect(t('l9.sub.remaining', { n: 5 })).toContain('حروف')
    expect(t('l9.sub.remaining', { n: 11 })).toContain('حرف')
  })
})

describe('the exported-rows count', () => {
  it('inflects in English', () => {
    const t = createTranslator('en').t
    expect(t('l9.grade.rows', { n: 1 })).toBe('1 row')
    expect(t('l9.grade.rows', { n: 4 })).toBe('4 rows')
  })

  it('uses the Arabic forms for one, two, a few and many', async () => {
    await ensureCatalog('ar')
    const t = createTranslator('ar').t
    expect(t('l9.grade.rows', { n: 1 })).toBe('صف واحد')
    expect(t('l9.grade.rows', { n: 2 })).toBe('صفّين')
    expect(t('l9.grade.rows', { n: 4 })).toContain('صفوف')
    expect(t('l9.grade.rows', { n: 12 })).toContain('صف')
  })
})
