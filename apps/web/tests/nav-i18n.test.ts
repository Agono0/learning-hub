/**
 * The nav's translation seam as it actually is: every item resolves through `shell.nav.<slug>` in
 * the active locale, a href with no key falls back to its English label rather than showing a key,
 * and every item in NAV has a key in both locales - the check that keeps an English label from
 * reappearing in an Arabic nav.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import { NAV, navGroupLabel, navItemLabel, navItemShortLabel, navSlug } from '../src/components/nav'

const ar = createTranslator('ar')
const en = createTranslator('en')
const t = (key: string) => ar.t(key)

describe('nav labels', () => {
  it('gives every item in NAV a key in both locales', () => {
    const missing: string[] = []
    for (const group of NAV) {
      for (const item of group.items) {
        const key = `shell.nav.${navSlug(item.href)}`
        if (!en.has(key) || !ar.has(key)) missing.push(key)
      }
    }
    expect(missing).toEqual([])
  })

  it('renders the Arabic label, not the English one, for a translated item', () => {
    const item = { href: '/diagnostics', label: 'Diagnostics' }
    expect(navItemLabel(item as never, t)).toBe(ar.t('shell.nav.diagnostics'))
    expect(navItemLabel(item as never, t)).not.toBe('Diagnostics')
  })

  it('falls back to the English label for an item nobody has translated', () => {
    const item = { href: '/not-a-real-screen', label: 'Nonsense' }
    expect(navItemLabel(item as never, t)).toBe('Nonsense')
  })

  it('translates every group heading', () => {
    for (const group of NAV) {
      expect(navGroupLabel(group.group, t)).not.toBe(group.group)
    }
  })

  it('keeps a short label short in Arabic when the item has one', () => {
    const item = { href: '/diagnostics', label: 'Diagnostics', shortLabel: 'Diag' }
    expect(navItemShortLabel(item as never, t)).toBe(ar.t('shell.navShort.diagnostics'))
  })
})
