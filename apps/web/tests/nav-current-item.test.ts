/**
 * currentItem picks the most specific nav item, not the first one that matches.
 *
 * Found while building Settings > Platform runtime: a settings subpage sits under
 * `/settings`, which is listed earlier in the flat nav list, so a first-match scan
 * answered `/settings` for every settings subpage and the nav highlighted the
 * Settings index while the reader was somewhere else. The cases below are the ones
 * that were wrong, plus the root, which must keep matching only itself.
 */
import { describe, expect, it } from 'vitest'

import { ALL_NAV_ITEMS, currentItem, isActive } from '@/components/nav'

describe('currentItem is the longest prefix match', () => {
  it('picks a settings subpage over the settings index', () => {
    expect(currentItem('/settings/developer')?.href).toBe('/settings/developer')
    expect(currentItem('/settings/log-redaction')?.href).toBe('/settings/log-redaction')
    expect(currentItem('/settings/residency')?.href).toBe('/settings/residency')
  })

  it('still picks the settings index for the index itself, with or without a trailing slash', () => {
    expect(currentItem('/settings')?.href).toBe('/settings')
    expect(currentItem('/settings/')?.href).toBe('/settings')
  })

  it('picks a nested page over its parent', () => {
    expect(currentItem('/tasks/projects')?.href).toBe('/tasks/projects')
    expect(currentItem('/tasks')?.href).toBe('/tasks')
  })

  it('keeps the root item to the root', () => {
    expect(currentItem('/')?.href).toBe('/')
    expect(currentItem('/decks')?.href).toBe('/decks')
  })

  it('treats an empty or missing path as the root, as normalizePath does', () => {
    expect(currentItem('')?.href).toBe('/')
    expect(currentItem(null)?.href).toBe('/')
  })

  it('returns nothing for a path no item owns', () => {
    expect(currentItem('/not-a-route')).toBeUndefined()
  })

  it('is consistent with isActive: whatever it returns does match the path', () => {
    for (const path of ['/', '/settings', '/settings/developer', '/decks', '/tasks/projects']) {
      const item = currentItem(path)
      if (item) expect(isActive(path, item.href)).toBe(true)
    }
  })

  it('has no duplicate hrefs, which would make the tie-break arbitrary', () => {
    const hrefs = ALL_NAV_ITEMS.map((item) => item.href)
    expect(new Set(hrefs).size).toBe(hrefs.length)
  })
})
