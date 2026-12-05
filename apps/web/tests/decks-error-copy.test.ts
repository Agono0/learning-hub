import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'

// The decks page used to set English literals as error text ('upload failed', 'network error',
// 'generation failed', 'save failed'), so an Arabic reader met them raw. They go through the
// catalog now. This pins that the keys exist in both locales and that the literals are gone.
const KEYS = [
  'l7.decks.error.upload',
  'l7.decks.error.network',
  'l7.decks.error.generate',
  'l7.decks.error.save',
]

describe('decks page error copy', () => {
  it.each(KEYS)('%s has a sentence in en and ar', (key) => {
    expect(en[key]?.length).toBeGreaterThan(10)
    expect(ar[key]?.length).toBeGreaterThan(10)
    expect(ar[key]).not.toBe(en[key])
  })

  it('the page no longer sets the bare English literals', () => {
    const src = readFileSync(resolve(__dirname, '../app/decks/page.tsx'), 'utf8')
    for (const lit of ['upload failed', 'network error', 'generation failed', 'save failed']) {
      expect(src).not.toContain(`'${lit}'`)
    }
    for (const key of KEYS) expect(src).toContain(`t('${key}')`)
  })
})
