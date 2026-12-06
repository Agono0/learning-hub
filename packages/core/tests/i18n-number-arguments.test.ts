/**
 * @file packages/core/tests/i18n-number-arguments.test.ts
 * @description How a message writes a number argument.
 *
 * The translator formats an argument it receives as a number and leaves a string alone. The
 * numerals preference decides the digits; the grouping option decides the separator. A reader who
 * has not chosen a preference is still owed the grouping the options ask for, and a string that
 * holds a digit is still never reformatted.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'

// `k.plain` is a fixture key the keys-used baseline already lists: a test that names its own key
// must not grow that list, and the key's own name carries nothing here.
const catalogs = { en: { 'k.plain': 'Value {n}' }, ar: { 'k.plain': 'القيمة {n}' } }

function write(n: number, options: { numerals?: string; grouping?: boolean } = {}): string {
  return createTranslator('en', catalogs, options).t('k.plain', { n })
}

describe('a number argument in a message', () => {
  it('leaves a quantity ungrouped unless the caller asks', () => {
    expect(write(1200)).toBe('Value 1200')
    expect(write(1200, { grouping: false })).toBe('Value 1200')
  })

  it('groups a quantity when the caller asks for grouping, even with no numerals preference', () => {
    expect(write(1200, { grouping: true })).toBe('Value 1,200')
  })

  it('keeps a translator with no options byte-identical to one that asks for no grouping', () => {
    const bare = createTranslator('en', catalogs)
    const explicit = createTranslator('en', catalogs, { grouping: false })
    expect(bare.t('k.plain', { n: 5000 })).toBe(explicit.t('k.plain', { n: 5000 }))
    expect(bare.t('k.plain', { n: 5000 })).toBe('Value 5000')
  })

  it('groups with the preference that asks for Latin digits', () => {
    expect(write(1200, { numerals: 'latn' })).toBe('Value 1,200')
  })

  it('writes Arabic-Indic digits with the Arabic separator', () => {
    // U+066C is the Arabic thousands separator, U+0661 and U+0662 are ١ and ٢.
    expect(write(1200, { numerals: 'arab' })).toBe('Value \u0661\u066c\u0662\u0660\u0660')
  })

  it('never reformats a string that holds a digit', () => {
    expect(createTranslator('en', catalogs).t('k.plain', { n: '1200' })).toBe('Value 1200')
  })
})
