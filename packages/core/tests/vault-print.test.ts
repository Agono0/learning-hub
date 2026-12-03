/** Print order: root first, then the tree in sidebar order, never trashed pages or repeats. */
import { describe, expect, it } from 'vitest'
import { printOrder, type PrintablePage } from '../src/vault/index'

const p = (
  id: string,
  parentId: string | null,
  position: string,
  deletedAt: number | null = null,
) => ({ id, parentId, title: id, position, deletedAt }) as PrintablePage

const pages = [
  p('root', null, 'a'),
  p('b', 'root', 'b'),
  p('a', 'root', 'a'),
  p('a1', 'a', 'a'),
  p('gone', 'root', 'c', 1),
  p('other', null, 'b'),
]

describe('printOrder', () => {
  it('prints the root alone without sub-pages', () => {
    expect(printOrder(pages, 'root', false)).toEqual(['root'])
  })
  it('walks the tree in position order, parents first, skipping trashed pages', () => {
    expect(printOrder(pages, 'root', true)).toEqual(['root', 'a', 'a1', 'b'])
  })
  it('starts from a sub-page', () => {
    expect(printOrder(pages, 'a', true)).toEqual(['a', 'a1'])
  })
  it('gives nothing for an unknown or trashed root', () => {
    expect(printOrder(pages, 'nope', true)).toEqual([])
    expect(printOrder(pages, 'gone', true)).toEqual([])
  })
  it('orders two sub-pages that share a position by page id, not by title', () => {
    // A merge can leave two pages at one key (BLK-004). The sidebar order breaks that tie by id,
    // so the printout has to as well: a printout in title order is a page that prints in an order
    // the person never arranged.
    const tied = [
      p('root', null, 'a'),
      { id: 'z-page', parentId: 'root', title: 'Alpha', position: 'a', deletedAt: null },
      { id: 'a-page', parentId: 'root', title: 'Zulu', position: 'a', deletedAt: null },
    ] as PrintablePage[]
    expect(printOrder(tied, 'root', true)).toEqual(['root', 'a-page', 'z-page'])
  })
  it('survives a parent loop and respects the limit', () => {
    const loop = [p('x', 'y', 'a'), p('y', 'x', 'a')]
    expect(printOrder(loop, 'x', true)).toEqual(['x', 'y'])
    expect(printOrder(pages, 'root', true, 2)).toEqual(['root', 'a'])
  })
})
