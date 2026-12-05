import { expect, it } from 'vitest'
import {
  createPage,
  movePage,
  pageAncestors,
  pageChildren,
  pageDescendants,
  type PageMap,
} from '../src/pages'
const w = '00000000000000000000000001'
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
it('bounds create and move depth at 12', () => {
  let pages: PageMap = new Map()
  for (let n = 2; n <= 13; n++)
    pages = createPage(
      pages,
      { id: id(n), workspaceId: w, parentId: n === 2 ? null : id(n - 1) },
      1,
    ).pages
  expect(pageAncestors(pages, id(13), w)).toHaveLength(11)
  expect(pageDescendants(pages, id(2), w)).toHaveLength(11)
  expect(() => createPage(pages, { id: id(14), workspaceId: w, parentId: id(13) }, 2)).toThrow(
    'depth',
  )
  pages = createPage(pages, { id: id(14), workspaceId: w }, 2).pages
  expect(() => movePage(pages, id(14), w, id(13), 0, 3)).toThrow('12')
})
it('orders deterministically and refuses corrupt cycles', () => {
  let pages = createPage(new Map(), { id: id(2), workspaceId: w }, 1).pages
  pages = createPage(pages, { id: id(3), workspaceId: w }, 1).pages
  pages.set(id(3), { ...pages.get(id(3))!, position: pages.get(id(2))!.position })
  expect(pageChildren(pages, w, null).map((p) => p.id)).toEqual([id(2), id(3)])
  pages.set(id(2), { ...pages.get(id(2))!, parentId: id(3) })
  pages.set(id(3), { ...pages.get(id(3))!, parentId: id(2) })
  expect(() => pageAncestors(pages, id(2), w)).toThrow('cycle')
  expect(() => pageDescendants(pages, id(2), w)).toThrow('cycle')
})
it('walks a wide 5000-page tree without recursion', () => {
  const root = createPage(new Map(), { id: id(2), workspaceId: w }, 1).changed[0]
  const pages = new Map([[root.id, root]])
  for (let n = 3; n < 5003; n++) pages.set(id(n), { ...root, id: id(n), parentId: root.id })
  expect(pageDescendants(pages, root.id, w)).toHaveLength(5000)
})
