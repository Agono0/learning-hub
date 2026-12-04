import { describe, expect, it } from 'vitest'
import {
  applyRebalance,
  planFingerprint,
  previewRebalance,
  refuseRebalance,
  type RebalanceInput,
  type RebalanceItem,
} from '../src/planner/rebalance'
import {
  EMPTY_HISTORY,
  HISTORY_CAP,
  appendHistory,
  planHistoryPage,
  historyVisibleTo,
} from '../src/planner/history'
import { planDayAdd } from '../src/planner/plan-days'

const today = '2026-12-02'
const item = (id: string, offset: number, over: Partial<RebalanceItem> = {}): RebalanceItem => ({
  id,
  day: planDayAdd(today, offset),
  done: false,
  dropped: false,
  ...over,
})
const input = (items: RebalanceItem[], over: Partial<RebalanceInput> = {}): RebalanceInput => ({
  items,
  today,
  lastDay: planDayAdd(today, 4),
  ceilingItems: 10,
  ...over,
})
const many = (n: number, offset: number, prefix: string) =>
  Array.from({ length: n }, (_, i) => item(`${prefix}${i}`, offset))

describe('PLN-182 rebalance preview', () => {
  it('spreads overdue work over the days left, within the ceiling', () => {
    const items = [...many(10, -3, 'o'), ...many(2, 1, 'f')]
    const p = previewRebalance(input(items))
    expect(p.days).toHaveLength(5)
    expect(p.shortfallItems).toBe(0)
    expect(p.diff.every((d) => d.after <= 10)).toBe(true)
    expect(p.diff.reduce((n, d) => n + d.after, 0)).toBe(12)
    expect(p.moves.every((m) => m.from < today || p.diff.length > 0)).toBe(true)
  })

  it('shows before and after counts per day', () => {
    const p = previewRebalance(input(many(8, 0, 'a')))
    const t = p.diff.find((d) => d.date === today)!
    expect(t.before).toBe(8)
    expect(t.after).toBeLessThan(8)
  })

  it('states an impossible fit as a shortfall in items and offers catch-up or a soft deadline move', () => {
    const p = previewRebalance(input(many(60, 0, 'a'), { ceilingItems: 10 }))
    expect(p.shortfallItems).toBe(10)
    expect(p.unplacedIds).toHaveLength(10)
    expect(p.offers).toEqual(['catch-up', 'soft-deadline-move'])
    expect(p.limitSetBy).toBe('ceiling')
    expect(p.dayLimit).toBe(10)
  })

  it('never exceeds the model cap even with a larger ceiling', () => {
    const p = previewRebalance(input(many(3000, 0, 'a'), { ceilingItems: 900 }))
    expect(p.dayLimit).toBe(500)
    expect(p.limitSetBy).toBe('model-cap')
  })

  it('keeps work off rest days and allows empty days', () => {
    const rest = planDayAdd(today, 1)
    const p = previewRebalance(input([item('a', 1), item('b', 0)], { restDays: [rest] }))
    expect(p.days).not.toContain(rest)
    expect(p.moves.find((m) => m.id === 'a')?.to).not.toBe(rest)
  })

  it('never re-adds dropped or done items', () => {
    const p = previewRebalance(
      input([item('a', -1, { dropped: true }), item('b', -1, { done: true }), item('c', -1)]),
    )
    expect(p.moves.map((m) => m.id)).toEqual(['c'])
    expect(p.diff.reduce((n, d) => n + d.after, 0)).toBe(1)
  })

  it('moves nothing when already balanced', () => {
    const items = [item('a', 0), item('b', 1), item('c', 2), item('d', 3), item('e', 4)]
    expect(previewRebalance(input(items)).unchanged).toBe(true)
  })

  it('keeps work on or before the last day (the hard deadline)', () => {
    const p = previewRebalance(input([item('late', 9)]))
    expect(p.moves[0]!.to <= planDayAdd(today, 4)).toBe(true)
  })

  it('is deterministic', () => {
    const items = many(25, -2, 'x')
    expect(previewRebalance(input(items))).toEqual(previewRebalance(input([...items].reverse())))
  })
})

describe('PLN-182 apply and refuse', () => {
  const items = many(12, -1, 'x')
  it('an accepted rebalance is one history entry', () => {
    const inp = input(items)
    const preview = previewRebalance(inp)
    const out = applyRebalance(inp, preview, planFingerprint(inp.items), EMPTY_HISTORY)
    expect(out.history.entries).toHaveLength(1)
    expect(out.history.entries[0]).toMatchObject({
      kind: 'rebalance-accepted',
      counts: { items: preview.moves.length },
    })
    expect(out.items.filter((i) => i.day !== planDayAdd(today, -1)).length).toBe(
      preview.moves.length,
    )
  })

  it('refusing leaves the plan and history exactly as they were', () => {
    const inp = input(items)
    const out = refuseRebalance(inp, EMPTY_HISTORY)
    expect(out.items).toEqual(inp.items)
    expect(out.history).toBe(EMPTY_HISTORY)
  })

  it('refuses a stale preview', () => {
    const inp = input(items)
    const preview = previewRebalance(inp)
    const fp = planFingerprint(inp.items)
    const changed = input([...items.slice(1)])
    expect(() => applyRebalance(changed, preview, fp, EMPTY_HISTORY)).toThrow(/changed/)
  })
})

describe('PLN-186 history', () => {
  it('builds summaries from counts only', () => {
    const h = appendHistory(EMPTY_HISTORY, {
      day: today,
      kind: 'ceiling-changed',
      counts: { from: 30, to: 20 },
    })
    expect(h.entries[0]!.summary).toBe('Daily ceiling changed from 30 to 20 items.')
  })
  it('caps at 100 entries and drops entries older than a year', () => {
    let h = EMPTY_HISTORY
    for (let i = 0; i < 130; i++)
      h = appendHistory(h, { day: today, kind: 'item-deferred', counts: { items: 1 } })
    expect(h.entries).toHaveLength(HISTORY_CAP)
    expect(h.entries[0]!.seq).toBe(31)
    const old = appendHistory(EMPTY_HISTORY, {
      day: '2025-01-01',
      kind: 'plan-created',
      counts: { items: 5, days: 10 },
    })
    const next = appendHistory(old, {
      day: today,
      kind: 'plan-created',
      counts: { items: 1, days: 1 },
    })
    expect(next.entries).toHaveLength(1)
  })
  it('entries are frozen: no edit path', () => {
    const h = appendHistory(EMPTY_HISTORY, {
      day: today,
      kind: 'plan-created',
      counts: { items: 1, days: 1 },
    })
    expect(() => {
      ;(h.entries[0] as { summary: string }).summary = 'x'
    }).toThrow()
  })
  it('pages newest first', () => {
    let h = EMPTY_HISTORY
    for (let i = 0; i < 5; i++)
      h = appendHistory(h, { day: today, kind: 'item-dropped', counts: { items: i } })
    const p1 = planHistoryPage(h, 2)
    expect(p1.entries.map((e) => e.seq)).toEqual([5, 4])
    const p2 = planHistoryPage(h, 2, p1.nextBeforeSeq)
    expect(p2.entries.map((e) => e.seq)).toEqual([3, 2])
  })
  it('is visible to the learner only', () => {
    expect(historyVisibleTo('learner')).toBe(true)
    expect(['teacher', 'group', 'league'].some((a) => historyVisibleTo(a as 'teacher'))).toBe(false)
  })
  it('rejects fake days and sanitizes counts', () => {
    expect(() =>
      appendHistory(EMPTY_HISTORY, { day: '2026-13-01', kind: 'plan-created' }),
    ).toThrow()
    const h = appendHistory(EMPTY_HISTORY, {
      day: today,
      kind: 'item-dropped',
      counts: { items: -4.7 },
    })
    expect(h.entries[0]!.counts.items).toBe(0)
  })
})

describe('PLN-186 history order', () => {
  it('is newest first by sequence, even when entry days are not increasing', () => {
    const days = ['2026-12-05', '2026-12-02', '2026-12-09', '2026-12-01', '2026-12-07']
    let h = EMPTY_HISTORY
    for (const day of days)
      h = appendHistory(h, { day, kind: 'rebalance-accepted', counts: { items: 1, days: 1 } })
    const page = planHistoryPage(h, 10)
    expect(page.entries.map((e) => e.seq)).toEqual([5, 4, 3, 2, 1])
    expect(page.entries.map((e) => e.day)).toEqual([...days].reverse())
  })

  it('pages never repeat or skip an entry across a mixed set', () => {
    let h = EMPTY_HISTORY
    for (const day of ['2026-12-05', '2026-12-02', '2026-12-09', '2026-12-01', '2026-12-07']) {
      h = appendHistory(h, { day, kind: 'rebalance-accepted', counts: { items: 1, days: 1 } })
    }
    const seen: number[] = []
    let before: number | null = null
    do {
      const p = planHistoryPage(h, 2, before)
      seen.push(...p.entries.map((e) => e.seq))
      before = p.nextBeforeSeq
    } while (before !== null)
    expect(seen).toEqual([5, 4, 3, 2, 1])
  })
})
