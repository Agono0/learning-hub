/** Slice S6-AM strings: both locales carry the same keys, every message parses, plurals select. */
import { describe, expect, it } from 'vitest'
import { formatMessage, validateMessage } from '../src/i18n/index'
import { en } from '../src/i18n/catalogs/lanes/s6am-surgery-prefs'
import { ar } from '../src/i18n/catalogs/lanes/s6am-surgery-prefs.ar'
import { EDITOR_PREF_ROWS } from '../src/blocks/editor-prefs-rows'

describe('s6am lane', () => {
  it('has the same keys in English and Arabic', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })

  it('validates in its own locale', () => {
    for (const [key, message] of Object.entries(en))
      expect(validateMessage('en', message), key).toEqual([])
    for (const [key, message] of Object.entries(ar))
      expect(validateMessage('ar', message), key).toEqual([])
  })

  it('selects the passage length plural in every Arabic category', () => {
    const key = 's6am.passage.refused.too-long'
    expect(formatMessage(en[key]!, { count: 1 }, 'en')).toContain('1 character')
    expect(formatMessage(en[key]!, { count: 500 }, 'en')).toContain('500 characters')
    const forms = [0, 1, 2, 3, 11, 100].map((count) => formatMessage(ar[key]!, { count }, 'ar'))
    expect(new Set(forms).size).toBe(forms.length)
  })

  it('covers the keys the Vim row names', () => {
    const row = EDITOR_PREF_ROWS.find((r) => r.id === 'editor.vimMode')!
    expect(en[row.labelKey]).toBeTruthy()
    expect(ar[row.hintKey]).toBeTruthy()
  })
})
