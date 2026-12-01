import { describe, expect, it } from 'vitest'
import { dropZoneAt, planTreeDrop } from '../src/pages/tree-drop'
import { MAX_PAGE_DEPTH, type Page } from '../src/pages/types'

const W = 'W'.repeat(26)
function page(id: string, parentId: string | null, position: string, extra: Partial<Page> = {}) {
  return {
    id,
    workspaceId: W,
    parentId,
    kind: 'doc',
    title: id,
    icon: null,
    cover: null,
    properties: {},
    position,
    locked: false,
    width: null,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    deletedRootId: null,
    ...extra,
  } as Page
}
const map = (...pages: Page[]) => new Map(pages.map((p) => [p.id, p]))

describe('dropZoneAt', () => {
  it('uses the top and bottom quarter as edges and the middle as nest', () => {
    expect(dropZoneAt(0)).toBe('before')
    expect(dropZoneAt(0.24)).toBe('before')
    expect(dropZoneAt(0.5)).toBe('inside')
    expect(dropZoneAt(0.76)).toBe('after')
    expect(dropZoneAt(1)).toBe('after')
  })
})

describe('planTreeDrop', () => {
  const pages = map(
    page('a', null, 'a'),
    page('b', null, 'b'),
    page('c', null, 'c'),
    page('a1', 'a', 'a'),
    page('a2', 'a', 'b'),
  )
  it('nests at the end of the target children', () => {
    expect(planTreeDrop(pages, 'b', 'a', 'inside', W)).toEqual({
      ok: true,
      parentId: 'a',
      index: 2,
    })
  })
  it('reorders before and after a sibling', () => {
    expect(planTreeDrop(pages, 'c', 'a', 'before', W)).toEqual({
      ok: true,
      parentId: null,
      index: 0,
    })
    expect(planTreeDrop(pages, 'a', 'b', 'after', W)).toEqual({
      ok: true,
      parentId: null,
      index: 1,
    })
  })
  it('re-parents by dropping on the edge of a nested row', () => {
    expect(planTreeDrop(pages, 'c', 'a2', 'before', W)).toEqual({
      ok: true,
      parentId: 'a',
      index: 1,
    })
  })
  it('refuses a drop into the dragged page own subtree', () => {
    expect(planTreeDrop(pages, 'a', 'a1', 'inside', W)).toEqual({ ok: false, reason: 'descendant' })
    expect(planTreeDrop(pages, 'a', 'a2', 'after', W)).toEqual({ ok: false, reason: 'descendant' })
  })
  it('refuses a drop on itself and a drop that changes nothing', () => {
    expect(planTreeDrop(pages, 'a', 'a', 'inside', W)).toEqual({ ok: false, reason: 'self' })
    expect(planTreeDrop(pages, 'b', 'a', 'after', W)).toEqual({ ok: false, reason: 'self' })
  })
  it('refuses a locked destination', () => {
    const locked = map(page('a', null, 'a', { locked: true }), page('b', null, 'b'))
    expect(planTreeDrop(locked, 'b', 'a', 'inside', W)).toEqual({ ok: false, reason: 'locked' })
  })
  it('refuses nesting past the depth cap', () => {
    const chain: Page[] = []
    for (let i = 0; i < MAX_PAGE_DEPTH; i++)
      chain.push(page(`n${i}`, i === 0 ? null : `n${i - 1}`, 'a'))
    chain.push(page('loose', null, 'b'))
    const deep = map(...chain)
    expect(planTreeDrop(deep, 'loose', `n${MAX_PAGE_DEPTH - 1}`, 'inside', W)).toEqual({
      ok: false,
      reason: 'depth',
    })
  })
  it('refuses missing, trashed and cross-workspace pages', () => {
    const mixed = map(
      page('a', null, 'a'),
      page('t', null, 'b', { deletedAt: 5 }),
      page('x', null, 'c', { workspaceId: 'Z'.repeat(26) }),
    )
    expect(planTreeDrop(mixed, 'a', 'nope', 'inside', W)).toEqual({ ok: false, reason: 'missing' })
    expect(planTreeDrop(mixed, 'a', 't', 'inside', W)).toEqual({ ok: false, reason: 'missing' })
    expect(planTreeDrop(mixed, 'a', 'x', 'inside', W)).toEqual({ ok: false, reason: 'workspace' })
  })
})
