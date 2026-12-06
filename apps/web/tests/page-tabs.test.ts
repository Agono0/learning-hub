import { describe, expect, it } from 'vitest'
import {
  EMPTY_TABS,
  adoptRemoteTabs,
  MAX_TABS,
  activateTab,
  arrowTarget,
  closeSplit,
  closeTab,
  openSplit,
  openTab,
  parseTabs,
  pruneTabs,
  serializeTabs,
  swapSplit,
} from '@/lib/page-tabs'
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
const open = (...ns: number[]) => ns.reduce((s, n) => openTab(s, id(n)), EMPTY_TABS)

describe('page tabs model', () => {
  it('opens, dedupes and ignores invalid ids', () => {
    const s = open(1, 2, 1)
    expect(s.tabs).toEqual([id(1), id(2)])
    expect(s.activeId).toBe(id(1))
    expect(openTab(s, 'bad')).toBe(s)
  })
  it('caps tabs and never evicts the active or split tab', () => {
    let s = open(...Array.from({ length: MAX_TABS }, (_, i) => i + 1))
    s = openSplit(s, id(1))
    s = openTab(s, id(99))
    expect(s.tabs).toHaveLength(MAX_TABS)
    expect(s.tabs).toContain(id(1))
    expect(s.activeId).toBe(id(99))
  })
  it('closing the active tab activates its neighbour, or the previous at the end', () => {
    const s = activateTab(open(1, 2, 3), id(2))
    expect(closeTab(s, id(2)).activeId).toBe(id(3))
    expect(closeTab(activateTab(s, id(3)), id(3)).activeId).toBe(id(2))
    expect(closeTab(open(1), id(1))).toEqual(EMPTY_TABS)
  })
  it('split refuses the active page and clears when it becomes active', () => {
    const s = open(1, 2)
    expect(openSplit(s, id(2)).activeId).toBe(id(2))
    expect(openSplit(s, id(2))).toBe(s)
    const t = openSplit(s, id(1))
    expect(t.splitId).toBe(id(1))
    expect(activateTab(t, id(1)).splitId).toBeNull()
    expect(closeSplit(t).splitId).toBeNull()
  })
  it('swap exchanges primary and split', () => {
    const s = swapSplit(openSplit(open(1, 2), id(1)))
    expect([s.activeId, s.splitId]).toEqual([id(1), id(2)])
    expect(swapSplit(open(1))).toEqual(open(1))
  })
  it('prunes missing pages', () => {
    const s = pruneTabs(openSplit(open(1, 2, 3), id(1)), (x) => x !== id(3) && x !== id(1))
    expect(s.tabs).toEqual([id(1 + 1)])
    expect(s.activeId).toBe(id(2))
    expect(s.splitId).toBeNull()
  })
  it('arrow keys swap in RTL and wrap', () => {
    expect(arrowTarget('ArrowRight', 0, 3, false)).toBe(1)
    expect(arrowTarget('ArrowRight', 0, 3, true)).toBe(2)
    expect(arrowTarget('ArrowLeft', 0, 3, true)).toBe(1)
    expect(arrowTarget('Home', 2, 3, true)).toBe(0)
    expect(arrowTarget('a', 0, 3, false)).toBeNull()
    expect(arrowTarget('End', 0, 0, false)).toBeNull()
  })
  it('round-trips storage and survives garbage', () => {
    const s = openSplit(open(1, 2), id(1))
    expect(parseTabs(serializeTabs(s))).toEqual(s)
    expect(parseTabs('{nope')).toEqual(EMPTY_TABS)
    expect(
      parseTabs(JSON.stringify({ tabs: ['x', id(1)], activeId: 'x', splitId: id(1) })),
    ).toEqual({
      tabs: [id(1)],
      activeId: id(1),
      splitId: null,
    })
    expect(parseTabs(null)).toEqual(EMPTY_TABS)
  })
})

describe('adoptRemoteTabs (another window wrote the list)', () => {
  const raw = (tabs: number[], activeId: number | null, splitId: number | null = null) =>
    serializeTabs({
      tabs: tabs.map(id),
      activeId: activeId === null ? null : id(activeId),
      splitId: splitId === null ? null : id(splitId),
    })
  it('takes the other list but keeps the page open here', () => {
    const local = open(1, 2)
    const next = adoptRemoteTabs(local, raw([1, 3, 4], 4))
    expect(next.activeId).toBe(id(2))
    expect(next.tabs).toEqual([id(1), id(3), id(4), id(2)])
  })
  it('keeps the active page when the cap forces an eviction, and never evicts the split', () => {
    const local = open(1)
    const many = Array.from({ length: MAX_TABS }, (_, i) => i + 10)
    const next = adoptRemoteTabs(local, raw(many, 10, 11))
    expect(next.tabs).toHaveLength(MAX_TABS)
    expect(next.tabs).toContain(id(1))
    expect(next.splitId).toBe(id(11))
    expect(next.tabs).toContain(id(11))
  })
  it('drops a split that equals the page open here', () => {
    const local = open(2)
    expect(adoptRemoteTabs(local, raw([2, 3], 3, 2)).splitId).toBeNull()
  })
  it('ignores a removed key, malformed JSON and an emptied list', () => {
    const local = open(1, 2)
    expect(adoptRemoteTabs(local, null)).toBe(local)
    expect(adoptRemoteTabs(local, '{nope')).toBe(local)
    expect(adoptRemoteTabs(local, raw([], null))).toBe(local)
  })
})
