import { describe, expect, it } from 'vitest'
import {
  createPage,
  movePage,
  patchPage,
  restorePage,
  trashPage,
  validatePage,
  type PageMap,
} from '../src/pages'
const w = '00000000000000000000000001'
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
function seed(count = 3) {
  let pages: PageMap = new Map()
  for (let n = 2; n < count + 2; n++)
    pages = createPage(pages, { id: id(n), workspaceId: w, title: 'Repeated' }, 1).pages
  return pages
}
describe('page operations', () => {
  it('creates duplicate titles with independent ids without mutating source', () => {
    const pages = seed(),
      next = createPage(pages, { id: id(9), workspaceId: w, title: 'Repeated' }, 2)
    expect(pages.size).toBe(3)
    expect(next.pages.size).toBe(4)
    expect(next.changed[0].kind).toBe('doc')
    expect(next.changed[0].parentId).toBeNull()
    expect(() => createPage(next.pages, { id: id(9), workspaceId: w }, 3)).toThrow('already exists')
  })
  it('patches metadata but not identity, kind or workspace', () => {
    const pages = seed()
    expect(patchPage(pages, id(2), w, { title: 'عنوان' }, 2).pages.get(id(2))!.title).toBe('عنوان')
    expect(() => patchPage(pages, id(2), w, { kind: 'row' } as never, 2)).toThrow('immutable')
    expect(() => patchPage(pages, id(2), w, { title: 'late' }, 0)).toThrow('precedes')
  })
  it('respects locks and permits unlock-only patches', () => {
    const locked = patchPage(seed(), id(2), w, { locked: true }, 2).pages
    expect(() => patchPage(locked, id(2), w, { title: 'no' }, 3)).toThrow('locked')
    expect(() => patchPage(locked, id(2), w, { title: 'no', locked: false }, 3)).toThrow('locked')
    expect(patchPage(locked, id(2), w, { locked: false }, 3).changed[0].locked).toBe(false)
    expect(() => createPage(locked, { id: id(8), workspaceId: w, parentId: id(2) }, 3)).toThrow(
      'locked',
    )
  })
  it('moves without cycles, changes ownership nowhere and preserves source', () => {
    const initial = seed(),
      moved = movePage(initial, id(3), w, id(2), 0, 2).pages
    expect(moved.get(id(3))!.parentId).toBe(id(2))
    expect(initial.get(id(3))!.parentId).toBeNull()
    expect(() => movePage(moved, id(2), w, id(3), 0, 3)).toThrow('subtree')
    expect(() => movePage(moved, id(3), id(99), null, 0, 3)).toThrow('unavailable')
    expect(() => movePage(moved, id(3), w, null, -1, 3)).toThrow('index')
  })
  it('restores exactly a deletion group without reviving earlier deletions', () => {
    let pages = movePage(seed(), id(3), w, id(2), 0, 2).pages
    pages = trashPage(pages, id(3), w, 3, id(20)).pages
    pages = trashPage(pages, id(2), w, 4, id(21)).pages
    expect(pages.get(id(3))!.deletedRootId).toBe(id(20))
    const restored = restorePage(pages, id(2), w, 5)
    expect(restored.changed.map((p) => p.id)).toEqual([id(2)])
    expect(restored.pages.get(id(3))!.deletedAt).toBe(3)
    expect(() => trashPage(pages, id(4), w, 5, id(20))).toThrow('already exists')
  })
  it('restores a child at root when its parent remains deleted', () => {
    let pages = movePage(seed(), id(3), w, id(2), 0, 2).pages
    pages = trashPage(pages, id(2), w, 3, id(20)).pages
    const restored = restorePage(pages, id(3), w, 4)
    expect(restored.missingParentId).toBe(id(2))
    expect(restored.pages.get(id(3))!.parentId).toBeNull()
    expect(restored.pages.get(id(2))!.deletedAt).toBe(3)
    expect(restorePage(restored.pages, id(3), w, 5).changed).toEqual([])
  })
  it('refuses malformed boundary state', () => {
    const page = seed().get(id(2))!
    for (const patch of [
      { workspaceId: 'bad' },
      { position: '' },
      { deletedAt: 2 },
      { updatedAt: -1 },
      { properties: [] },
    ])
      expect(() => validatePage({ ...page, ...patch } as never)).toThrow()
  })
})

it('is atomic when a descendant lock prevents deletion', () => {
  const pages = movePage(seed(), id(3), w, id(2), 0, 2).pages
  const locked = patchPage(pages, id(3), w, { locked: true }, 3).pages
  expect(() => trashPage(locked, id(2), w, 4, id(20))).toThrow('locked')
  expect(locked.get(id(2))!.deletedAt).toBeNull()
  expect(locked.get(id(3))!.deletedAt).toBeNull()
})
it('reorders siblings and preserves every page exactly once', () => {
  const pages = seed(20)
  for (let n = 2; n < 22; n++) {
    const moved = movePage(pages, id(n), w, null, 0, 2)
    expect(moved.pages.size).toBe(20)
    expect(new Set(moved.changed.map((p) => p.position)).size).toBe(20)
    expect(moved.changed[0].id).toBe(id(n))
    expect(moved.changed.every((p) => p.workspaceId === w && p.parentId === null)).toBe(true)
  }
})
