import { describe, expect, it } from 'vitest'
import { classifyUpdateError, updateFailureText } from '../src/platform/update-errors'

describe('updater failure kinds (spec 25/10 PLAT-156)', () => {
  it('classifies by wording', () => {
    expect(classifyUpdateError(new Error('Signature verification failed'))).toBe('verification')
    expect(classifyUpdateError('cannot downgrade to an older version')).toBe('downgrade')
    expect(classifyUpdateError(new Error('request timed out'))).toBe('network')
    expect(classifyUpdateError(42)).toBe('other')
    expect(classifyUpdateError(null)).toBe('other')
  })
  it('every kind has plain copy; safety kinds say the version is untouched', () => {
    expect(updateFailureText('verification')).toMatch(/untouched/)
    expect(updateFailureText('other')).toMatch(/untouched/)
    expect(updateFailureText('network')).toMatch(/connection/)
    expect(updateFailureText('downgrade')).toMatch(/older/)
  })
})

describe('updater failure copy in Arabic', () => {
  it('uses the catalog when a translator is passed', async () => {
    const { createTranslator } = await import('@learning-hub/core')
    const ar = createTranslator('ar')
    for (const kind of ['verification', 'downgrade', 'network', 'other'] as const) {
      const text = updateFailureText(kind, ar.t)
      expect(text).not.toBe(updateFailureText(kind))
      expect(text).toMatch(/[\u0600-\u06FF]/)
    }
    const en = createTranslator('en')
    expect(updateFailureText('network', en.t)).toBe(updateFailureText('network'))
  })
})
