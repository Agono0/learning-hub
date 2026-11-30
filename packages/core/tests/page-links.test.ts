import { expect, it } from 'vitest'
import { createPage, extractPageLinks, patchPage, resolvePageTarget } from '../src/pages'
import type { Block } from '../src/blocks'
const w = '00000000000000000000000001',
  a = '00000000000000000000000002',
  b = '00000000000000000000000003'
function seed() {
  return createPage(
    createPage(new Map(), { id: a, workspaceId: w, title: 'Source' }, 1).pages,
    { id: b, workspaceId: w, title: 'أَلْف' },
    1,
  ).pages
}
function block(text: Block['text']): Block {
  return {
    id: '00000000000000000000000004',
    pageId: a,
    parentId: null,
    type: 'paragraph',
    props: {},
    text,
    position: 'V',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }
}
it('resolves Arabic folded titles and aliases without crossing workspace boundaries', () => {
  const pages = seed()
  expect(resolvePageTarget(pages, w, 'الف').status).toBe('resolved')
  expect(resolvePageTarget(pages, a, b).status).toBe('unresolved')
  expect(
    resolvePageTarget(pages, w, 'other', [{ workspaceId: w, pageId: b, alias: 'other' }]).status,
  ).toBe('resolved')
  const duplicate = createPage(
    pages,
    { id: '00000000000000000000000005', workspaceId: w, title: 'الف' },
    2,
  ).pages
  expect(resolvePageTarget(duplicate, w, 'الف').status).toBe('ambiguous')
})
it('stores every occurrence and retains unresolved refs without resolved title copies', () => {
  const pages = seed(),
    blocks = [
      block([
        { t: '\ufffc', ref: { kind: 'page', pageId: b } },
        { t: '\ufffc', ref: { kind: 'page', pageId: b } },
        { t: '\ufffc', ref: { kind: 'page', title: 'Missing' } },
      ]),
    ]
  const rows = extractPageLinks(blocks, pages, a, w)
  expect(rows).toHaveLength(3)
  expect(rows.map((r) => r.occurrence)).toEqual([0, 1, 2])
  expect(rows[2].targetPageId).toBeNull()
  expect(rows[2].rawTarget).toBe('Missing')
  expect(rows[0].rawTarget).toBe(b)
  expect(
    extractPageLinks(blocks, patchPage(pages, b, w, { title: 'Renamed' }, 2).pages, a, w),
  ).toEqual(rows)
  expect(extractPageLinks(blocks, pages, a, b)).toEqual([])
})
it('does not rebind a deleted authoritative id to a lookalike title', () => {
  const pages = seed()
  pages.set(b, { ...pages.get(b)!, deletedAt: 2, deletedRootId: a })
  const rows = extractPageLinks(
    [block([{ t: '\ufffc', ref: { kind: 'page', pageId: b, title: 'Source' } }])],
    pages,
    a,
    w,
  )
  expect(rows[0].targetPageId).toBeNull()
})
it('resolves block targets only when live and inside a visible page', () => {
  const pages = seed(),
    source = block([{ t: '\ufffc', ref: { kind: 'block', blockId: b } }])
  const target = { ...block([]), id: b, pageId: b }
  expect(extractPageLinks([source, target], pages, a, w)[0].targetBlockId).toBe(b)
  expect(
    extractPageLinks([source, { ...target, deletedAt: 2 }], pages, a, w)[0].targetPageId,
  ).toBeNull()
})
