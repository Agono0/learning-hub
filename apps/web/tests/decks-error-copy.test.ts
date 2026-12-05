import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'

// The decks page used to set bare English literals as error text, so an Arabic reader met them
// raw. They go through the catalog now. This pins that the keys exist in both locales and that the literals are gone.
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

  it('the page no longer sets a bare string literal as error text', () => {
    const src = readFileSync(resolve(__dirname, '../app/decks/page.tsx'), 'utf8')
    // setError('...'), setUploadError('...'), and `data.error ?? '...'` fallbacks.
    expect(src).not.toMatch(/set(Upload)?Error\(\s*['"`]/u)
    expect(src).not.toMatch(/data\.error \?\? ['"`]/u)
    for (const key of KEYS) expect(src).toContain(`t('${key}')`)
  })
})
