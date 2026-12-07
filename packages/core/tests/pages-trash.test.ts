/**
 * The page trash (PGS-004): one entry per deletion, the days left, where a restore lands, and the
 * notice a link to a trashed page resolves to.
 */
import { describe, expect, it } from 'vitest'
import { newBlockId } from '../src/blocks/ids'
import {
  checkEmptyPageTrash,
  expiredPageTrash,
  listPageTrash,
  PAGE_TRASH_RETENTION_DAYS,
  pageTrashVisibleTo,
  trashedPageNotice,
  trashPage,
  type Page,
  type PageMap,
} from '../src/pages'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 11, 5, 12)
const W = newBlockId(1_600_000_000_010)
const OTHER = newBlockId(1_600_000_000_011)
const A = newBlockId(1_600_000_000_001)
const B = newBlockId(1_600_000_000_002)
const C = newBlockId(1_600_000_000_003)
const X = newBlockId(1_600_000_000_004)
const ZZ = newBlockId(1_600_000_000_005)

/** A deletion operation id is a ULID. */
const ops = new Map<string, string>()
const op = (n: string): string => {
  if (!ops.has(n)) ops.set(n, newBlockId(1_700_000_000_000 + Number(n)))
  return ops.get(n) as string
}

function page(id: string, parentId: string | null, over: Partial<Page> = {}): Page {
  return {
    id,
    workspaceId: W,
    parentId,
    kind: 'doc',
    title: id,
    icon: null,
    cover: null,
    properties: {},
    position: id,
    locked: false,
    width: null,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    deletedRootId: null,
    ...over,
  }
}
const map = (...ps: Page[]): PageMap => new Map(ps.map((p) => [p.id, p]))

function trash(pages: PageMap, id: string, at: number, op: string): PageMap {
  return trashPage(pages, id, W, at, op).pages
}

describe('listPageTrash', () => {
  it('lists a deleted subtree as one entry headed by the page that was deleted', () => {
    const live = map(page(A, null), page(B, A), page(C, B))
    const t = trash(live, A, NOW - DAY, op('1'))
    const entries = listPageTrash(t, W, NOW)
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      rootId: A,
      operationId: op('1'),
      pageCount: 3,
      daysLeft: 29,
    })
  })

  it('keeps a descendant deleted earlier as its own entry', () => {
    let t = map(page(A, null), page(B, A), page(C, B))
    t = trash(t, C, NOW - 5 * DAY, op('1'))
    t = trash(t, A, NOW - DAY, op('2'))
    const entries = listPageTrash(t, W, NOW)
    expect(entries.map((e) => [e.rootId, e.pageCount])).toEqual([
      [A, 2],
      [C, 1],
    ])
  })

  it('names the missing parent when the parent is gone or itself in trash', () => {
    let t = map(page(A, null), page(B, A))
    t = trash(t, B, NOW - 2 * DAY, op('1'))
    expect(listPageTrash(t, W, NOW)[0]).toMatchObject({
      restoreTo: 'original',
      missingParentId: null,
    })
    t = trash(t, A, NOW - DAY, op('2'))
    const b = listPageTrash(t, W, NOW).find((e) => e.rootId === B)
    expect(b).toMatchObject({ restoreTo: 'parent-missing', missingParentId: A })
  })

  it('says top-level for a root page and ignores other workspaces', () => {
    let t: PageMap = new Map([...map(page(A, null)), ...map(page(X, null, { workspaceId: OTHER }))])
    t = trash(t, A, NOW, op('1'))
    t = new Map(t).set(
      X,
      page(X, null, { workspaceId: OTHER, deletedAt: NOW, deletedRootId: op('9') }),
    )
    const entries = listPageTrash(t, W, NOW)
    expect(entries.map((e) => e.rootId)).toEqual([A])
    expect(entries[0].restoreTo).toBe('top-level')
  })

  it('filters by title, ignoring case', () => {
    let t = map(page(A, null, { title: 'Week 3 Notes' }), page(B, null, { title: 'Budget' }))
    t = trash(t, A, NOW, op('1'))
    t = trash(t, B, NOW, op('2'))
    expect(listPageTrash(t, W, NOW, 'week').map((e) => e.rootId)).toEqual([A])
  })

  it('orders newest first', () => {
    let t = map(page(A, null), page(B, null))
    t = trash(t, A, NOW - 3 * DAY, op('1'))
    t = trash(t, B, NOW - DAY, op('2'))
    expect(listPageTrash(t, W, NOW).map((e) => e.rootId)).toEqual([B, A])
  })
})

describe('retention', () => {
  it('is 30 days: 29 days in trash is kept, 31 is expired', () => {
    expect(PAGE_TRASH_RETENTION_DAYS).toBe(30)
    let t = map(page(A, null), page(B, null))
    t = trash(t, A, NOW - 29 * DAY, op('1'))
    t = trash(t, B, NOW - 31 * DAY, op('2'))
    const entries = listPageTrash(t, W, NOW)
    expect(entries.find((e) => e.rootId === A)).toMatchObject({ expired: false, daysLeft: 1 })
    expect(entries.find((e) => e.rootId === B)).toMatchObject({ expired: true, daysLeft: 0 })
    expect(expiredPageTrash(entries).map((e) => e.rootId)).toEqual([B])
  })

  it('treats a corrupt stamp as expired and sorts it last', () => {
    let t = map(page(A, null), page(B, null))
    t = trash(t, A, NOW - DAY, op('1'))
    t = new Map(t).set(B, page(B, null, { deletedAt: Number.NaN, deletedRootId: op('2') }))
    const entries = listPageTrash(t, W, NOW)
    expect(entries.map((e) => e.rootId)).toEqual([A, B])
    expect(entries[1].expired).toBe(true)
  })
})

describe('trashedPageNotice', () => {
  it('answers a trashed descendant with the head to restore', () => {
    let t = map(page(A, null), page(B, A))
    t = trash(t, A, NOW - DAY, op('1'))
    expect(trashedPageNotice(t, B, W, NOW)).toMatchObject({
      pageId: B,
      restoreRootId: A,
      daysLeft: 29,
      expired: false,
    })
  })

  it('says it cannot tell when the deletion has no trash row', () => {
    // A deleted page with no operation id. The write paths always stamp one, and validatePage
    // refuses a page whose two deletion columns disagree, but the schema's columns are nullable and
    // unpaired and listPageTrash skips such a page, so the notice is the one place it surfaces.
    // Before this it read as expired with 0 days left, the state that stops a restore.
    const t = map(page(A, null, { deletedAt: NOW - DAY, deletedRootId: null }))
    expect(trashedPageNotice(t, A, W, NOW)).toMatchObject({
      pageId: A,
      daysLeft: null,
      expired: null,
      restoreRootId: A,
    })
  })

  it('answers null for a live page, an unknown id and another workspace', () => {
    const t = map(page(A, null))
    expect(trashedPageNotice(t, A, W, NOW)).toBeNull()
    expect(trashedPageNotice(t, ZZ, W, NOW)).toBeNull()
    expect(trashedPageNotice(trash(t, A, NOW, op('1')), A, OTHER, NOW)).toBeNull()
  })
})

describe('checkEmptyPageTrash', () => {
  it('needs the typed count to equal the entries, and something to empty', () => {
    let t = map(page(A, null), page(B, null))
    t = trash(t, A, NOW, op('1'))
    t = trash(t, B, NOW, op('2'))
    const entries = listPageTrash(t, W, NOW)
    expect(checkEmptyPageTrash(entries, ' 2 ')).toEqual({ ok: true, count: 2 })
    expect(checkEmptyPageTrash(entries, '1')).toEqual({
      ok: false,
      reason: 'count-mismatch',
      count: 2,
    })
    expect(checkEmptyPageTrash(entries, 'delete')).toMatchObject({ ok: false })
    expect(checkEmptyPageTrash([], '0')).toEqual({
      ok: false,
      reason: 'nothing-to-empty',
      count: 0,
    })
  })
})

describe('pageTrashVisibleTo', () => {
  const twoDeletions = () => {
    let t = map(page(A, null), page(B, null))
    t = trash(t, A, NOW - 2 * DAY, op('1'))
    t = trash(t, B, NOW - DAY, op('2'))
    return listPageTrash(t, W, NOW)
  }

  it('shows an admin every deletion', () => {
    const visible = pageTrashVisibleTo(twoDeletions(), { actorId: 'me', isAdmin: true }, new Map())
    expect(visible.map((e) => e.rootId)).toEqual([B, A])
  })

  it('shows a member only the deletions the log attributes to them', () => {
    const by = new Map([
      [A, 'me'],
      [B, 'someone-else'],
    ])
    const who = { actorId: 'me', isAdmin: false }
    const visible = pageTrashVisibleTo(twoDeletions(), who, by)
    expect(visible.map((e) => e.rootId)).toEqual([A])
  })

  it('keeps an unattributed deletion visible to a member', () => {
    const visible = pageTrashVisibleTo(twoDeletions(), { actorId: 'me', isAdmin: false }, new Map())
    expect(visible.map((e) => e.rootId)).toEqual([B, A])
  })
})
