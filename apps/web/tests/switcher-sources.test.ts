import { describe, expect, it } from 'vitest'
import {
  aliasesOf,
  hrefForItem,
  mergeItems,
  notesToItems,
  pagesToItems,
  type PageRowLike,
} from '../src/lib/switcher-sources'

const page = (id: string, title: string, extra: Partial<PageRowLike> = {}): PageRowLike => ({
  id,
  title,
  parentId: null,
  updatedAt: 1,
  ...extra,
})

describe('aliasesOf', () => {
  it('reads arrays and comma text, dropping junk', () => {
    expect(aliasesOf({ aliases: [' a ', 3, '', 'b'] })).toEqual(['a', 'b'])
    expect(aliasesOf({ aliases: 'x, y ,,' })).toEqual(['x', 'y'])
    expect(aliasesOf(undefined)).toEqual([])
    expect(aliasesOf({ aliases: 7 })).toEqual([])
  })
})

describe('pagesToItems', () => {
  it('builds ancestor paths and flags daily pages', () => {
    const items = pagesToItems([
      page('A', 'School'),
      page('B', 'Math', { parentId: 'A' }),
      page('C', 'Homework', { parentId: 'B', properties: { aliases: 'hw' } }),
      page('D', '2026-11-30', { properties: { daily: '2026-11-30' } }),
    ])
    expect(items.find((i) => i.id === 'page:C')).toMatchObject({
      path: ['School', 'Math'],
      aliases: ['hw'],
      kind: 'page',
    })
    expect(items.find((i) => i.id === 'page:D')?.kind).toBe('daily')
  })
  it('skips trashed pages and survives parent cycles', () => {
    const items = pagesToItems([
      page('A', 'One', { parentId: 'B' }),
      page('B', 'Two', { parentId: 'A' }),
      page('T', 'Gone', { deletedAt: 5 }),
    ])
    expect(items.map((i) => i.id)).toEqual(['page:A', 'page:B'])
    expect(items[0]!.path).toEqual(['Two'])
  })
  it('caps the path length', () => {
    const chain = Array.from({ length: 8 }, (_, i) =>
      page(`P${i}`, `L${i}`, { parentId: i === 0 ? null : `P${i - 1}` }),
    )
    expect(pagesToItems(chain).at(-1)!.path).toEqual(['L3', 'L4', 'L5', 'L6'])
  })
})

describe('notes, links and merging', () => {
  it('maps notes', () => {
    expect(notesToItems([{ id: 4, title: ' Hi ', updatedAt: '2026-11-30T00:00:00.000Z' }])).toEqual(
      [
        {
          id: 'note:4',
          kind: 'note',
          title: 'Hi',
          updatedAt: Date.parse('2026-11-30T00:00:00.000Z'),
        },
      ],
    )
    expect(notesToItems([{ id: 1, title: 'x', updatedAt: 'bad' }])[0]!.updatedAt).toBe(0)
  })
  it('builds hrefs', () => {
    expect(hrefForItem({ id: 'page:01ABC' })).toBe('/p?pageId=01ABC')
    expect(hrefForItem({ id: 'note:9' })).toBe('/notes?noteId=9')
    expect(hrefForItem({ id: 'other' })).toBe('/p')
  })
  it('dedupes by id', () => {
    const a = { id: 'x', kind: 'page' as const, title: 'a' }
    expect(mergeItems([a], [{ ...a, title: 'b' }])).toHaveLength(1)
  })
})
