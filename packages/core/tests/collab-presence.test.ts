import { describe, expect, it } from 'vitest'
import {
  COLLAB_PALETTE,
  DARK_BACKGROUND,
  LIGHT_BACKGROUND,
  assignColors,
  clampLabel,
  collapseParticipants,
  contrastRatio,
  createCursorThrottle,
  cursorVisible,
  deriveTabState,
  edgeArrows,
  effectiveState,
  heartbeatSchema,
  initialsOf,
  stackLayout,
  type TabRow,
} from '../src/collab-presence'

const T0 = 1_000_000
const base = { visible: true, focusedBlockId: null, lastInputAt: T0, canEdit: true, now: T0 }

describe('deriveTabState', () => {
  it('is viewing with no focused block and active input', () => {
    expect(deriveTabState(base)).toBe('viewing')
  })
  it('is editing while a block has focus and the last input is under 5 s old', () => {
    const s = { ...base, focusedBlockId: 'b1', lastTypedAt: T0 - 4_999 }
    expect(deriveTabState(s)).toBe('editing')
    expect(deriveTabState({ ...s, lastTypedAt: T0 - 5_000 })).toBe('active')
  })
  it('moves to idle after 60 s without input', () => {
    expect(deriveTabState({ ...base, focusedBlockId: 'b1', now: T0 + 60_000 })).toBe('idle')
    expect(deriveTabState({ ...base, now: T0 + 59_999 })).toBe('viewing')
  })
  it('is away at once when the tab is hidden, even with fresh input', () => {
    expect(deriveTabState({ ...base, visible: false, focusedBlockId: 'b1' })).toBe('away')
  })
  it('never reports editing for a read-only viewer', () => {
    expect(deriveTabState({ ...base, focusedBlockId: 'b1', canEdit: false })).toBe('active')
  })
  it('reports invisible when the person chose it', () => {
    expect(deriveTabState({ ...base, invisible: true })).toBe('invisible')
  })
})

describe('effectiveState', () => {
  it('keeps the state for 29 s and goes offline at 30 s', () => {
    const row = { state: 'editing' as const, lastSeenAt: T0 }
    expect(effectiveState(row, T0 + 29_999)).toBe('editing')
    expect(effectiveState(row, T0 + 30_000)).toBe('offline')
  })
})

const tab = (over: Partial<TabRow>): TabRow => ({
  userId: 'u1',
  deviceId: 'd1',
  tabId: 't1',
  state: 'viewing',
  lastSeenAt: T0,
  joinedAt: T0,
  ...over,
})

describe('collapseParticipants', () => {
  it('collapses two tabs of one device to one entry with the most active state', () => {
    const out = collapseParticipants(
      [tab({ tabId: 't1', state: 'idle' }), tab({ tabId: 't2', state: 'editing' })],
      { now: T0 + 1000 },
    )
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ state: 'editing', deviceCount: 1, tabCount: 2 })
    expect(out[0]!.tabIds).toEqual(['t1', 't2'])
  })
  it('counts two devices of one person on one avatar', () => {
    const out = collapseParticipants([tab({}), tab({ deviceId: 'd2', tabId: 't9' })], { now: T0 })
    expect(out).toHaveLength(1)
    expect(out[0]!.deviceCount).toBe(2)
  })
  it('drops a tab that has not beaten for 60 s', () => {
    expect(collapseParticipants([tab({})], { now: T0 + 60_000 })).toEqual([])
  })
  it('shows a tab silent for 30 s as offline', () => {
    expect(collapseParticipants([tab({})], { now: T0 + 30_000 })[0]!.state).toBe('offline')
  })
  it('leaves invisible people out and removes revoked people even while they beat', () => {
    const rows = [tab({ state: 'invisible' }), tab({ userId: 'u2', tabId: 'x' })]
    expect(collapseParticipants(rows, { now: T0 }).map((p) => p.userId)).toEqual(['u2'])
    expect(collapseParticipants(rows, { now: T0, revokedUserIds: new Set(['u2']) })).toEqual([])
  })
  it('clamps editing to active for read-only people', () => {
    const out = collapseParticipants([tab({ state: 'editing' })], {
      now: T0,
      readOnlyUserIds: new Set(['u1']),
    })
    expect(out[0]!.state).toBe('active')
  })
  it('orders by join time', () => {
    const out = collapseParticipants(
      [tab({ userId: 'b', joinedAt: T0 + 5 }), tab({ userId: 'a', joinedAt: T0 + 9, tabId: 'q' })],
      { now: T0 + 10 },
    )
    expect(out.map((p) => p.userId)).toEqual(['b', 'a'])
  })
})

describe('stackLayout', () => {
  it('shows 8 avatars and a count', () => {
    const r = stackLayout(Array.from({ length: 11 }, (_, i) => i))
    expect(r.shown).toHaveLength(8)
    expect(r.overflow).toBe(3)
    expect(stackLayout([1, 2]).overflow).toBe(0)
  })
})

describe('heartbeatSchema', () => {
  it('refuses unknown keys, so a caller cannot name another user', () => {
    const ok = { pageId: 'p', deviceId: 'd', tabId: 't', state: 'viewing' }
    expect(heartbeatSchema.safeParse(ok).success).toBe(true)
    expect(heartbeatSchema.safeParse({ ...ok, userId: 'someone' }).success).toBe(false)
    expect(heartbeatSchema.safeParse({ ...ok, state: 'offline' }).success).toBe(false)
  })
})

describe('palette', () => {
  it('has 10 colours that reach 3:1 on both the light and the dark page', () => {
    expect(new Set(COLLAB_PALETTE).size).toBe(10)
    for (const c of COLLAB_PALETTE) {
      expect(contrastRatio(c, LIGHT_BACKGROUND), c).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(c, DARK_BACKGROUND), c).toBeGreaterThanOrEqual(3)
    }
  })
  it('gives colours by join order and keeps them stable', () => {
    const first = assignColors(['a', 'b', 'c'])
    expect(first.get('a')).toBe(COLLAB_PALETTE[0])
    expect(first.get('c')).toBe(COLLAB_PALETTE[2])
    const after = assignColors(['b', 'c', 'd'], first)
    expect(after.get('b')).toBe(first.get('b'))
    expect(after.get('d')).toBe(COLLAB_PALETTE[0])
  })
  it('repeats the palette after ten people', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `u${i}`)
    const out = assignColors(ids)
    expect(out.get('u10')).toBe(COLLAB_PALETTE[0])
    expect(out.size).toBe(12)
  })
})

describe('cursor helpers', () => {
  it('throttles to one message per 50 ms and flushes the last position', () => {
    const t = createCursorThrottle<number>()
    expect(t.push(1, 0)).toBe(1)
    expect(t.push(2, 10)).toBeNull()
    expect(t.push(3, 20)).toBeNull()
    expect(t.pendingIn(20)).toBe(30)
    expect(t.flush(30)).toBeNull()
    expect(t.flush(50)).toBe(3)
    expect(t.flush(120)).toBeNull()
  })
  it('hides a cursor after 5 s', () => {
    expect(cursorVisible({ updatedAt: 0 }, 4_999)).toBe(true)
    expect(cursorVisible({ updatedAt: 0 }, 5_000)).toBe(false)
  })
  it('truncates labels at 24 characters and handles Arabic names', () => {
    expect(clampLabel('a'.repeat(30))).toHaveLength(24)
    expect(clampLabel('a'.repeat(30)).endsWith('\u2026')).toBe(true)
    expect(clampLabel('  أحمد  ')).toBe('أحمد')
    expect(initialsOf('Sara Lee')).toBe('SL')
    expect(initialsOf('أحمد علي')).toBe('أع')
  })
  it('shows at most 3 edge arrows, nearest first', () => {
    const out = edgeArrows([
      { userId: 'a', offsetY: -900 },
      { userId: 'b', offsetY: 200 },
      { userId: 'c', offsetY: -300 },
      { userId: 'd', offsetY: 1500 },
    ])
    expect(out).toEqual([
      { userId: 'b', direction: 'down' },
      { userId: 'c', direction: 'up' },
      { userId: 'a', direction: 'up' },
    ])
  })
})
