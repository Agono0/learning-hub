import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { ALL_NAV_ITEMS, NAV, navItemLabel } from '../src/components/nav'

const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'app')

/**
 * /settings/shortcuts had a screen and no way in: no navigation entry and no in-app link reached
 * it. This pins the entry: one item in the navigation model, in the same group as the other
 * settings pages, with a name in both languages.
 */
describe('the shortcuts settings screen is reachable from the navigation', () => {
  it('is a page, one navigation entry, and a name in both languages', () => {
    expect(existsSync(join(APP_DIR, 'settings', 'shortcuts', 'page.tsx'))).toBe(true)

    const entries = ALL_NAV_ITEMS.filter((i) => i.href === '/settings/shortcuts')
    expect(entries).toHaveLength(1)
    expect(navItemLabel(entries[0]!, createTranslator('en').t)).toBe('Keyboard shortcuts')
    expect(navItemLabel(entries[0]!, createTranslator('ar').t)).toBe('اختصارات لوحة المفاتيح')
  })

  it('sits in the same navigation group as the other settings pages', () => {
    const group = NAV.find((g) => g.items.some((i) => i.href === '/settings'))!
    expect(group.items.some((i) => i.href === '/settings/shortcuts')).toBe(true)
  })
})
