import { describe, expect, it } from 'vitest'
import {
  buildNavMenu,
  itemsForRemovedPages,
  navLinkOrder,
  SiteError,
  validateNavItems,
  type NavItem,
} from '../src/sites/index'

const item = (over: Partial<NavItem> & { id: string }): NavItem => ({
  parentId: null,
  kind: 'page',
  target: 'p1',
  label: '',
  position: 0,
  language: 'en',
  ...over,
})

const published = new Map([
  ['p1', 'intro'],
  ['p2', 'guide'],
])

describe('site navigation (NAV-001)', () => {
  it('renders a hidden item, a group and a two-language order, and refuses a cycle', () => {
    const items: NavItem[] = [
      item({ id: 'n1', target: 'p1', position: 2 }),
      item({ id: 'g1', kind: 'group', target: null, label: 'Learn', position: 1 }),
      item({ id: 'n2', target: 'p2', parentId: 'g1', position: 1 }),
      item({ id: 'n3', target: 'p9', position: 3 }), // unpublished page
      item({ id: 'a1', target: 'p2', position: 1, language: 'ar', label: 'دليل' }),
      item({ id: 'a2', target: 'p1', position: 2, language: 'ar', label: 'مقدمة' }),
    ]
    const menu = buildNavMenu(items, {
      language: 'en',
      publishedSlugs: published,
      pageTitles: new Map([['p1', 'Introduction']]),
    })
    // Order is the stored position, not creation order.
    expect(menu.map((e) => e.id)).toEqual(['g1', 'n1'])
    // The label defaults to the page title.
    expect(menu.find((e) => e.id === 'n1')?.label).toBe('Introduction')
    expect(menu[0]?.children.map((c) => c.href)).toEqual(['guide'])
    // The unpublished target is hidden from the public menu.
    const hidden = buildNavMenu(items, { language: 'en', publishedSlugs: published })
    expect(hidden.some((e) => e.id === 'n3')).toBe(false)
    // The Arabic menu keeps its own order.
    const ar = buildNavMenu(items, { language: 'ar', publishedSlugs: published })
    expect(ar.map((e) => e.id)).toEqual(['a1', 'a2'])
    // Document order for a keyboard user matches the rendered order.
    expect(navLinkOrder(menu)).toEqual(['guide', 'intro'])

    // A cycle is refused by construction.
    const cyclic = [item({ id: 'x', parentId: 'y' }), item({ id: 'y', parentId: 'x' })]
    expect(() => validateNavItems(cyclic)).toThrowError(SiteError)
    try {
      validateNavItems(cyclic)
    } catch (error) {
      expect((error as SiteError).code).toBe('nav_cycle')
    }
  })

  it('refuses a third level and an item without a target', () => {
    const deep = [
      item({ id: 'r' }),
      item({ id: 'c', parentId: 'r' }),
      item({ id: 'gc', parentId: 'c' }),
    ]
    expect(() => validateNavItems(deep)).toThrowError(/deeper than two levels/)
    expect(() => validateNavItems([item({ id: 'z', kind: 'external', target: '' })])).toThrowError(
      /needs a target/,
    )
    expect(() => validateNavItems([item({ id: 'g', kind: 'group', target: 'p1' })])).toThrowError(
      /cannot have a target/,
    )
  })

  it('reports the items a removed page took with it', () => {
    const items = [item({ id: 'n1', target: 'p1' }), item({ id: 'n2', target: 'p2' })]
    expect(itemsForRemovedPages(items, new Set(['p1'])).map((i) => i.id)).toEqual(['n1'])
  })
})
