import { expect, it } from 'vitest'
import {
  visiblePageRows,
  readRecentPages,
  recordRecentPage,
  removeRecentPage,
  pageLink,
  RECENT_MAX,
  RECENT_DWELL_MS,
} from '@/lib/page-navigation'
import type { Page } from '@learning-hub/core/pages/index'
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
const p = (n: number, parentId: string | null = null) =>
  ({
    id: id(n),
    workspaceId: id(1),
    parentId,
    title: `Page ${n}`,
    position: 'V',
    deletedAt: null,
  }) as Page
it('flattens only expanded descendants with sibling metadata', () => {
  const pages = [p(2), p(3, id(2)), p(4, id(2)), p(5)]
  expect(visiblePageRows(pages, id(1), new Set()).map((r) => r.page.id)).toEqual([id(2), id(5)])
  const rows = visiblePageRows(pages, id(1), new Set([id(2)]))
  expect(rows[1]).toMatchObject({ level: 2, size: 2, index: 1 })
  expect(rows).toHaveLength(4)
})
it('handles 5000 roots without recursive DOM assumptions and ignores other scopes/trash/cycles', () => {
  const pages = Array.from({ length: 5000 }, (_, i) => p(i + 2))
  expect(visiblePageRows(pages, id(1), new Set())).toHaveLength(5000)
  expect(
    visiblePageRows(
      [{ ...p(2), workspaceId: id(9) }, { ...p(3), deletedAt: 1 }, p(4, id(5)), p(5, id(4))],
      id(1),
      new Set([id(4), id(5)]),
    ),
  ).toEqual([])
})
it('searches Unicode titles independently of collapsed ancestors', () => {
  const pages = [p(2), { ...p(3, id(2)), title: 'دراسة أحمد' }]
  expect(visiblePageRows(pages, id(1), new Set(), 'أحمد')[0].page.id).toBe(id(3))
})
it('keeps recents per supplied workspace store, deduplicated, validated and capped30', () => {
  let r = readRecentPages(null)
  for (let i = 0; i < 35; i++) r = recordRecentPage(r, id(i + 2), i)
  expect(r).toHaveLength(RECENT_MAX)
  r = recordRecentPage(r, id(10), 100)
  expect(r[0].id).toBe(id(10))
  expect(new Set(r.map((x) => x.id)).size).toBe(RECENT_MAX)
  expect(readRecentPages('bad')).toEqual([])
  expect(readRecentPages('[{"id":"bad","openedAt":2}]')).toEqual([])
})
it('builds stable static query links without dynamic routes', () => {
  expect(pageLink(id(2))).toBe(`/p?pageId=${id(2)}`)
})

it('removes one recent and the dwell time is three seconds (PGS-271)', () => {
  let r = readRecentPages(null)
  for (let i = 0; i < 3; i++) r = recordRecentPage(r, id(i + 2), i)
  const after = removeRecentPage(r, id(3))
  expect(after.map((x) => x.id)).not.toContain(id(3))
  expect(after).toHaveLength(2)
  expect(removeRecentPage(after, id(99))).toEqual(after)
  expect(RECENT_DWELL_MS).toBe(3000)
})
