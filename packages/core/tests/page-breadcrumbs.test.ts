import { describe, expect, it, vi } from 'vitest'
import { BREADCRUMB_LABEL_MAX, buildBreadcrumbs, truncateCrumb } from '../src/pages/breadcrumbs'
import type { Page } from '../src/pages/types'

const W = 'W'.repeat(26)
function page(id: string, parentId: string | null, extra: Partial<Page> = {}): Page {
  return {
    id,
    workspaceId: W,
    parentId,
    kind: 'doc',
    title: `Title ${id}`,
    icon: null,
    cover: null,
    properties: {},
    position: 'a',
    locked: false,
    width: null,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    deletedRootId: null,
    ...extra,
  }
}
const map = (...pages: Page[]) => new Map(pages.map((p) => [p.id, p]))

describe('buildBreadcrumbs', () => {
  it('returns null for a page outside the workspace', () => {
    expect(buildBreadcrumbs(map(page('a', null)), 'a', 'other')).toBeNull()
    expect(buildBreadcrumbs(map(), 'a', W)).toBeNull()
  })

  it('draws the chain root to current and the last crumb is not a link', () => {
    const model = buildBreadcrumbs(map(page('a', null), page('b', 'a'), page('c', 'b')), 'c', W)!
    expect(model.crumbs.map((c) => c.pageId)).toEqual(['a', 'b', 'c'])
    expect(model.crumbs.map((c) => c.linkable)).toEqual([true, true, false])
    expect(model.crumbs[2].kind).toBe('current')
    expect(model.overflow).toEqual([])
  })

  it('follows a move on the next call', () => {
    const before = map(page('a', null), page('b', null), page('c', 'a'))
    const after = map(page('a', null), page('b', null), page('c', 'b'))
    expect(buildBreadcrumbs(before, 'c', W)!.crumbs[0].pageId).toBe('a')
    expect(buildBreadcrumbs(after, 'c', W)!.crumbs[0].pageId).toBe('b')
  })

  it('collapses above four levels into root, overflow, parent and current', () => {
    const pages = map(
      page('a', null),
      page('b', 'a'),
      page('c', 'b'),
      page('d', 'c'),
      page('e', 'd'),
      page('f', 'e'),
    )
    const model = buildBreadcrumbs(pages, 'f', W)!
    expect(model.crumbs.map((c) => c.pageId)).toEqual(['a', 'e', 'f'])
    expect(model.overflow.map((c) => c.pageId)).toEqual(['b', 'c', 'd'])
  })

  it('does not collapse at exactly four levels', () => {
    const pages = map(page('a', null), page('b', 'a'), page('c', 'b'), page('d', 'c'))
    const model = buildBreadcrumbs(pages, 'd', W)!
    expect(model.crumbs).toHaveLength(4)
    expect(model.overflow).toEqual([])
  })

  it('marks a trashed ancestor as not clickable while the current page stays normal', () => {
    const pages = map(page('a', null, { deletedAt: 5 }), page('b', 'a'))
    const model = buildBreadcrumbs(pages, 'b', W)!
    expect(model.crumbs[0]).toMatchObject({ kind: 'trashed', linkable: false, title: 'Title a' })
    expect(model.crumbs[1].kind).toBe('current')
  })

  it('shows an unreadable ancestor as a locked crumb with no title', () => {
    const pages = map(page('a', null, { title: 'Secret' }), page('b', 'a'))
    const model = buildBreadcrumbs(pages, 'b', W, { canRead: (p) => p.id !== 'a' })!
    expect(model.crumbs[0]).toMatchObject({ kind: 'locked', title: '', label: '', linkable: false })
    expect(JSON.stringify(model)).not.toContain('Secret')
  })

  it('cuts a cycle at the first repeat and reports it once', () => {
    const onCycle = vi.fn()
    const pages = map(page('a', 'c'), page('b', 'a'), page('c', 'b'))
    const model = buildBreadcrumbs(pages, 'c', W, { onCycle })!
    expect(model.cycle).toBe(true)
    expect(onCycle).toHaveBeenCalledTimes(1)
    expect(model.crumbs.at(-1)!.pageId).toBe('c')
    expect(new Set(model.crumbs.map((c) => c.key)).size).toBe(model.crumbs.length)
  })

  it('shows a gap marker for a missing ancestor and keeps the rest of the chain', () => {
    const pages = map(page('b', 'gone'), page('c', 'b'))
    const model = buildBreadcrumbs(pages, 'c', W)!
    expect(model.crumbs.map((c) => c.kind)).toEqual(['gap', 'page', 'current'])
  })

  it('treats an ancestor from another workspace as missing', () => {
    const pages = map(page('x', null, { workspaceId: 'Z'.repeat(26) }), page('c', 'x'))
    expect(buildBreadcrumbs(pages, 'c', W)!.crumbs.map((c) => c.kind)).toEqual(['gap', 'current'])
  })

  it('shows one shared crumb for a page reached through a share', () => {
    const pages = map(page('a', null), page('b', 'a'))
    const model = buildBreadcrumbs(pages, 'b', W, { sharedIds: new Set(['b']) })!
    expect(model.shared).toBe(true)
    expect(model.crumbs).toHaveLength(1)
    expect(model.crumbs[0].kind).toBe('shared')
  })

  it('leaves an untitled page with an empty label for the component to translate', () => {
    const model = buildBreadcrumbs(map(page('a', null, { title: '   ' })), 'a', W)!
    expect(model.crumbs[0]).toMatchObject({ title: '', label: '' })
  })
})

describe('truncateCrumb', () => {
  it('keeps a short title and cuts a long one at the limit with an ellipsis', () => {
    expect(truncateCrumb('Week 3')).toBe('Week 3')
    const cut = truncateCrumb('x'.repeat(60))
    expect(Array.from(cut)).toHaveLength(BREADCRUMB_LABEL_MAX)
    expect(cut.endsWith('\u2026')).toBe(true)
  })
  it('does not split an emoji or an Arabic letter', () => {
    const emoji = '\u{1F600}'.repeat(30)
    for (const ch of Array.from(truncateCrumb(emoji))) expect(ch).toMatch(/\u{1F600}|\u2026/u)
    const arabic = truncateCrumb('\u0645\u0631\u062d\u0628\u0627 '.repeat(10))
    expect(arabic).not.toContain('\uFFFD')
  })
  it('collapses inner whitespace', () => {
    expect(truncateCrumb('a   b\n c')).toBe('a b c')
  })
})
