import { describe, expect, it } from 'vitest'
import { applyFailureKey } from '../src/pages/template-apply'
import { en } from '../src/i18n/catalogs/lanes/a3-pages-workspace'
import { ar } from '../src/i18n/catalogs/lanes/a3-pages-workspace.ar'

describe('applyFailureKey (spec 04 PGS-262)', () => {
  it('names the lock, the non-blank page, a missing template and missing values', () => {
    expect(applyFailureKey(409, 'locked')).toBe('pagesWs.apply.locked')
    expect(applyFailureKey(409, 'not-empty')).toBe('pagesWs.apply.notEmpty')
    expect(applyFailureKey(404)).toBe('pagesWs.apply.missing')
    expect(applyFailureKey(400)).toBe('pagesWs.apply.needsValues')
  })
  it('falls back to one retryable error for anything else', () => {
    expect(applyFailureKey(500)).toBe('pagesWs.apply.failed')
    expect(applyFailureKey(409, 'other')).toBe('pagesWs.apply.failed')
  })
  it('has every key in English and Arabic', () => {
    for (const code of [
      'locked',
      'notEmpty',
      'missing',
      'needsValues',
      'failed',
      'replace',
      'applied',
      'retry',
    ]) {
      const key = `pagesWs.apply.${code}`
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toBeTruthy()
    }
    expect(en['pagesWs.apply.locked']).toContain('{title}')
    expect(ar['pagesWs.apply.locked']).toContain('{title}')
  })
})
