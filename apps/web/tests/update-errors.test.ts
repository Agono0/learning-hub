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
