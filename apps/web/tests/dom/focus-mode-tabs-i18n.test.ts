/**
 * The two mode tabs on `/focus` read their labels from the catalog, in both locales.
 *
 * The English words sat in the page source, so an Arabic `/focus` showed `Standard Focus` and
 * `Max Focus Mode` beside Arabic panel labels - the frame `focus-notes-list-dark-rtl-390.png` in
 * ui-shots run 47524284732 is the before. A mode chip is a label a reader chooses between, not a
 * product name, so both are keys now: `focPhone.page.tabStandard` and `focPhone.page.tabMax`.
 *
 * Two halves, because either one alone can pass while the page is still half-translated: the page
 * must take each label from the catalog, and the catalog must carry an Arabic label that is Arabic
 * script rather than the English words copied across.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/foc-phone'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/foc-phone.ar'

const PAGE = readFileSync(resolve(__dirname, '../../app/focus/page.tsx'), 'utf8')
const KEYS = ['focPhone.page.tabStandard', 'focPhone.page.tabMax'] as const
const ARABIC = /[\u0600-\u06FF]/

describe('the focus mode tabs', () => {
  it('takes both labels from the catalog instead of carrying the words', () => {
    for (const key of KEYS) expect(PAGE).toContain(`t('${key}')`)
    // One name for the one translator. The generator and the surface lane gate read literal
    // `t('...')` calls, so a second alias for the same function is a key no manifest can see -
    // which is why the page's other 71 keys were attributed to nothing.
    expect(PAGE).not.toContain('tShared')
    // The words themselves are gone from the page: a label in the source is a label that cannot
    // change language.
    expect(PAGE).not.toContain(laneEn['focPhone.page.tabStandard'])
    expect(PAGE).not.toContain(laneEn['focPhone.page.tabMax'])
  })

  it('carries an Arabic label for each key, written in Arabic', () => {
    for (const key of KEYS) {
      const english = laneEn[key]
      const arabic = laneAr[key]
      expect(english, key).toBeTruthy()
      expect(arabic, key).toBeTruthy()
      expect(arabic, key).toMatch(ARABIC)
      expect(arabic, key).not.toBe(english)
    }
  })
})
