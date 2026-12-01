import { describe, expect, it } from 'vitest'
import { createPage, patchPage, type PageMap } from '../src/pages'

const w = '00000000000000000000000001'
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed(): PageMap {
  let pages: PageMap = new Map()
  for (const n of [2, 3]) pages = createPage(pages, { id: id(n), workspaceId: w }, 1).pages
  return pages
}

describe('page width on the page row (DSG-13500.4, .6)', () => {
  it('starts with no chosen width', () => {
    expect(seed().get(id(2))?.width).toBeNull()
  })

  it('patches the width of one page only and keeps its title and order', () => {
    const pages = seed()
    const change = patchPage(pages, id(2), w, { width: 560 }, 5)
    expect(change.changed).toHaveLength(1)
    expect(change.pages.get(id(2))?.width).toBe(560)
    expect(change.pages.get(id(3))?.width).toBeNull()
    expect(change.pages.get(id(2))?.position).toBe(pages.get(id(2))?.position)
  })

  it('clears the width with null', () => {
    const set = patchPage(seed(), id(2), w, { width: 900 }, 5).pages
    expect(patchPage(set, id(2), w, { width: null }, 6).pages.get(id(2))?.width).toBeNull()
  })

  it('refuses a width change on a locked page', () => {
    const locked = patchPage(seed(), id(2), w, { locked: true }, 3).pages
    expect(() => patchPage(locked, id(2), w, { width: 700 }, 4)).toThrow('locked')
  })
})
