/**
 * The ink page's cleared callout has words in both locales.
 *
 * `app/ink/page.tsx` asks for `l6.ink.cleared` and `l6.ink.undoClear` after a page-wide clear, and
 * neither key was in any catalog: the callout painted `l6.ink.cleared` and `l6.ink.undoClear` as
 * themselves in English and in Arabic, and `check:i18n-parity` was red on main because of it.
 *
 * The ink route loads exactly one lane (`APP_INK_LANES`), so a key outside it has no fallback to
 * land on. Both halves are checked here: the words exist in both locales, and the lane that carries
 * them is the lane this route loads.
 */
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture.ar'
import { APP_INK_LANES } from '../app/ink/ink-lanes'

const KEYS = ['l6.ink.cleared', 'l6.ink.undoClear'] as const

describe('the ink page cleared callout', () => {
  it('says it in English and in Arabic', () => {
    for (const key of KEYS) {
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
    }
  })

  it('rides the lane the ink route loads', () => {
    expect([...APP_INK_LANES]).toContain('l6-learning-capture')
  })
})
