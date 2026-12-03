/** Theme collections: item limits, no nesting, no price, and one install at a time (MKT-1400). */
import { describe, expect, it } from 'vitest'
import {
  COLLECTION_MAX_ITEMS,
  COLLECTION_MIN_ITEMS,
  addToCollection,
  canEditCollection,
  deleteCollection,
  nextInstallStep,
  parseCollection,
  reorderCollection,
  type ThemeCollection,
} from '@learning-hub/core/online'

const items = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ themeId: `theme-${i}`, note: `why ${i}` }))

const collection = (over: Record<string, unknown> = {}) => ({
  id: 'col_1',
  title: 'Bridge club set',
  description: 'Two themes that pair',
  owner: { kind: 'user', id: 'u1' },
  items: items(3),
  ...over,
})

describe('what a collection is', () => {
  it('holds between two and twenty themes with a required title', () => {
    expect(parseCollection(collection()).ok).toBe(true)
    expect(parseCollection(collection({ items: items(COLLECTION_MIN_ITEMS) })).ok).toBe(true)
    expect(parseCollection(collection({ items: items(COLLECTION_MAX_ITEMS) })).ok).toBe(true)
  })

  it('refuses one item and twenty one items, naming the limit', () => {
    const few = parseCollection(collection({ items: items(1) }))
    expect(few.ok).toBe(false)
    if (few.ok) return
    expect(few.error).toEqual({ code: 'too_few_items', min: COLLECTION_MIN_ITEMS })

    const many = parseCollection(collection({ items: items(COLLECTION_MAX_ITEMS + 1) }))
    expect(many.ok).toBe(false)
    if (many.ok) return
    expect(many.error).toEqual({ code: 'too_many_items', max: COLLECTION_MAX_ITEMS })
  })

  it('refuses a title that is missing', () => {
    const result = parseCollection(collection({ title: '' }))
    expect(result.ok).toBe(false)
  })

  it('never contains another collection', () => {
    const nested = parseCollection(
      collection({ items: [{ themeId: 'theme-0', items: [{ themeId: 'theme-1' }] }, items(1)[0]] }),
    )
    expect(nested.ok).toBe(false)
    if (nested.ok) return
    expect(nested.error).toEqual({ code: 'nested_collection' })
  })

  it('has no price field anywhere, and refuses one by name rather than stripping it', () => {
    const priced = parseCollection(collection({ price: 5 }))
    expect(priced.ok).toBe(false)
    if (priced.ok) return
    expect(priced.error).toEqual({ code: 'price_not_allowed', field: 'price' })

    const pricedItem = parseCollection(
      collection({ items: [{ themeId: 'theme-0', price: 5 }, items(1)[0]] }),
    )
    expect(pricedItem.ok).toBe(false)
    if (pricedItem.ok) return
    expect(pricedItem.error).toEqual({ code: 'price_not_allowed', field: 'items.price' })
  })

  it('refuses an unknown field instead of quietly keeping it', () => {
    const result = parseCollection(collection({ secret: 'x' }))
    expect(result.ok).toBe(false)
  })
})

describe('who may edit', () => {
  const userCollection = parseCollection(collection()).ok
    ? (parseCollection(collection()) as { ok: true; collection: ThemeCollection }).collection
    : ({} as ThemeCollection)

  it('lets the owner edit their own collection and nobody else', () => {
    expect(canEditCollection(userCollection, { userId: 'u1', isSpaceEditor: false })).toBe(true)
    expect(canEditCollection(userCollection, { userId: 'u2', isSpaceEditor: true })).toBe(false)
  })

  it('lets a space editor edit a team collection', () => {
    const team = { ...userCollection, owner: { kind: 'team' as const, id: 'space1' } }
    expect(canEditCollection(team, { userId: 'u9', isSpaceEditor: true })).toBe(true)
    expect(canEditCollection(team, { userId: 'u9', isSpaceEditor: false })).toBe(false)
  })
})

describe('order', () => {
  const base = (parseCollection(collection()) as { ok: true; collection: ThemeCollection })
    .collection

  it('is manual: the owner moves an item and the list keeps that order', () => {
    const moved = reorderCollection(base, 2, 0)
    if (!moved.ok) throw new Error('expected a reorder')
    expect(moved.collection.items.map((item) => item.themeId)).toEqual([
      'theme-2',
      'theme-0',
      'theme-1',
    ])
  })

  it('refuses an index that is not in the list', () => {
    expect(reorderCollection(base, 9, 0).ok).toBe(false)
  })
})

describe('adding a theme', () => {
  const base = (parseCollection(collection()) as { ok: true; collection: ThemeCollection })
    .collection

  it('accepts a published theme and refuses one that is not', () => {
    const added = addToCollection(
      base,
      { themeId: 'theme-9' },
      { id: 'theme-9', state: 'published' },
    )
    expect(added.ok).toBe(true)
    const removed = addToCollection(
      base,
      { themeId: 'theme-9' },
      { id: 'theme-9', state: 'removed' },
    )
    expect(removed.ok).toBe(false)
    if (removed.ok) return
    expect(removed.error).toEqual({ code: 'not_a_theme', themeId: 'theme-9' })
  })

  it('refuses the same theme twice and going over the limit', () => {
    expect(
      addToCollection(base, { themeId: 'theme-0' }, { id: 'theme-0', state: 'published' }).ok,
    ).toBe(false)
    const full = { ...base, items: items(COLLECTION_MAX_ITEMS) }
    const over = addToCollection(full, { themeId: 'extra' }, { id: 'extra', state: 'published' })
    expect(over.ok).toBe(false)
    if (over.ok) return
    expect(over.error).toEqual({ code: 'too_many_items', max: COLLECTION_MAX_ITEMS })
  })
})

describe('installing', () => {
  const base = (parseCollection(collection()) as { ok: true; collection: ThemeCollection })
    .collection

  it('offers one theme at a time, never the whole set', () => {
    expect(nextInstallStep(base, [])).toEqual({ themeId: 'theme-0', note: 'why 0' })
    expect(nextInstallStep(base, ['theme-0'])).toEqual({ themeId: 'theme-1', note: 'why 1' })
    expect(nextInstallStep(base, ['theme-0', 'theme-1', 'theme-2'])).toBeNull()
  })

  it('deleting a collection uninstalls nothing', () => {
    expect(deleteCollection()).toEqual({ uninstalls: 0 })
  })
})
