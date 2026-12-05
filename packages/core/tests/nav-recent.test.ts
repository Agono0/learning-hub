import { describe, expect, it } from 'vitest'
import {
  EMPTY_RECENT,
  PINNED_MAX,
  RECENT_MAX,
  parseRecent,
  pinRecent,
  recordOpen,
  removeFromList,
  serializeRecent,
  unpinRecent,
  visibleLists,
  type RecentItem,
  type RecentState,
} from '../src/nav/recent'

const item = (n: number, extra: Partial<RecentItem> = {}): RecentItem => ({
  id: `course:${n}`,
  kind: 'course',
  path: `/courses/course?id=${n}`,
  title: `Course ${n}`,
  openedAt: n,
  ...extra,
})

describe('recent', () => {
  it('puts the latest open first and moves a repeat to the front', () => {
    let s = EMPTY_RECENT
    s = recordOpen(s, item(1))
    s = recordOpen(s, item(2))
    s = recordOpen(s, item(1, { openedAt: 9 }))
    expect(s.recent.map((r) => r.id)).toEqual(['course:1', 'course:2'])
    expect(s.recent[0]?.openedAt).toBe(9)
  })
  it('holds 20', () => {
    let s = EMPTY_RECENT
    for (let i = 1; i <= 25; i++) s = recordOpen(s, item(i))
    expect(s.recent).toHaveLength(RECENT_MAX)
    expect(s.recent[0]?.id).toBe('course:25')
    expect(s.recent.at(-1)?.id).toBe('course:6')
  })
  it('remove from list leaves the pin list and other rows alone and is undone by opening again', () => {
    let s = recordOpen(recordOpen(EMPTY_RECENT, item(1)), item(2))
    s = removeFromList(s, 'course:1')
    expect(s.recent.map((r) => r.id)).toEqual(['course:2'])
    s = recordOpen(s, item(1, { openedAt: 5 }))
    expect(s.recent.map((r) => r.id)).toEqual(['course:1', 'course:2'])
  })
})

describe('pins', () => {
  const base = (): RecentState => recordOpen(recordOpen(EMPTY_RECENT, item(1)), item(2))
  it('moves a recent item to the pins and keeps pin order', () => {
    const a = pinRecent(base(), 'course:1')
    expect(a.ok).toBe(true)
    if (!a.ok) return
    const b = pinRecent(a.state, 'course:2')
    if (!b.ok) throw new Error('expected ok')
    expect(b.state.pinned.map((p) => p.id)).toEqual(['course:1', 'course:2'])
    expect(b.state.recent).toEqual([])
  })
  it('pinning twice changes nothing; pinning an unknown item is refused', () => {
    const a = pinRecent(base(), 'course:1')
    if (!a.ok) throw new Error('expected ok')
    const again = pinRecent(a.state, 'course:1')
    expect(again).toEqual({ ok: true, state: a.state })
    expect(pinRecent(base(), 'course:99')).toEqual({ ok: false, reason: 'unknown' })
  })
  it('stops at 20 pins', () => {
    let s: RecentState = { recent: [], pinned: [] }
    for (let i = 1; i <= PINNED_MAX; i++) s = { ...s, pinned: [...s.pinned, item(i)] }
    s = { ...s, recent: [item(99)] }
    expect(pinRecent(s, 'course:99')).toEqual({ ok: false, reason: 'full' })
  })
  it('a pinned item stays pinned and is not shown twice when opened again', () => {
    const a = pinRecent(base(), 'course:1')
    if (!a.ok) throw new Error('expected ok')
    const s = recordOpen(a.state, item(1, { openedAt: 50 }))
    expect(s.pinned).toHaveLength(1)
    expect(s.pinned[0]?.openedAt).toBe(50)
    expect(s.recent.some((r) => r.id === 'course:1')).toBe(false)
  })
  it('unpin returns the item to recent in time order', () => {
    const a = pinRecent(base(), 'course:1')
    if (!a.ok) throw new Error('expected ok')
    const s = unpinRecent(a.state, 'course:1')
    expect(s.pinned).toEqual([])
    expect(s.recent.map((r) => r.id)).toEqual(['course:2', 'course:1'])
  })
  it('remove from list also removes a pin, never anything else', () => {
    const a = pinRecent(base(), 'course:1')
    if (!a.ok) throw new Error('expected ok')
    expect(removeFromList(a.state, 'course:1').pinned).toEqual([])
  })
})

describe('private items', () => {
  it('are hidden from both lists while locked and shown when unlocked', () => {
    const s: RecentState = {
      recent: [item(1, { private: true }), item(2)],
      pinned: [item(3, { private: true }), item(4)],
    }
    const locked = visibleLists(s, { locked: true })
    expect(locked.recent.map((r) => r.id)).toEqual(['course:2'])
    expect(locked.pinned.map((r) => r.id)).toEqual(['course:4'])
    expect(visibleLists(s, { locked: false })).toBe(s)
  })
})

describe('storage', () => {
  it('round trips', () => {
    const a = pinRecent(
      recordOpen(recordOpen(EMPTY_RECENT, item(1, { private: true })), item(2)),
      'course:2',
    )
    if (!a.ok) throw new Error('expected ok')
    expect(parseRecent(serializeRecent(a.state))).toEqual(a.state)
  })
  it('drops bad rows, duplicates across lists and over-cap rows', () => {
    const raw = JSON.stringify({
      v: 1,
      pinned: [item(1), { id: 'x' }, item(1)],
      recent: [
        item(1),
        { ...item(2), path: 'https://evil.example' },
        ...Array.from({ length: 30 }, (_, i) => item(i + 10)),
      ],
    })
    const s = parseRecent(raw)
    expect(s.pinned.map((p) => p.id)).toEqual(['course:1'])
    expect(s.recent).toHaveLength(RECENT_MAX)
    expect(s.recent.some((r) => r.id === 'course:1')).toBe(false)
    expect(s.recent[0]?.openedAt).toBeGreaterThanOrEqual(s.recent[1]?.openedAt ?? 0)
  })
  it('gives empty lists for corrupt data', () => {
    for (const raw of [null, '{', '1', '{"v":3}']) expect(parseRecent(raw)).toEqual(EMPTY_RECENT)
  })
})
