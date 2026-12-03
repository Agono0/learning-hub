import { describe, expect, it } from 'vitest'
import {
  CATCHUP_STALE_WINDOW_MINUTES,
  catchupBody,
  planCatchup,
  type MissedNotification,
} from '../src/notifications/catchup'

const NOW = '2026-12-02T10:00:00.000Z'
const minutesAgo = (m: number) => new Date(Date.parse(NOW) - m * 60_000).toISOString()

const item = (
  id: string,
  category: MissedNotification['category'],
  minutes: number,
): MissedNotification => ({ id, category, scheduledAtIso: minutesAgo(minutes), title: id })

describe('planCatchup (REL-1603)', () => {
  it('delivers at most one per category, the most recent', () => {
    const plan = planCatchup(
      [
        item('old-review', 'reviews', 90),
        item('new-review', 'reviews', 20),
        item('focus', 'focus', 30),
      ],
      { now: NOW, dailyCap: 10 },
    )
    expect(plan.deliveries.map((d) => d.item.id)).toEqual(['new-review', 'focus'])
    expect(plan.dropped.map((d) => [d.item.id, d.reason])).toEqual([['old-review', 'coalesced']])
  })

  it('drops an item older than the window instead of delivering it', () => {
    const plan = planCatchup([item('stale', 'reviews', CATCHUP_STALE_WINDOW_MINUTES + 1)], {
      now: NOW,
      dailyCap: 10,
    })
    expect(plan.deliveries).toHaveLength(0)
    expect(plan.dropped[0]).toMatchObject({ reason: 'stale' })
  })

  it('keeps an item exactly at the window edge', () => {
    const plan = planCatchup([item('edge', 'reviews', CATCHUP_STALE_WINDOW_MINUTES)], {
      now: NOW,
      dailyCap: 10,
    })
    expect(plan.deliveries.map((d) => d.item.id)).toEqual(['edge'])
  })

  it('counts catch-ups against the daily cap and records the rest', () => {
    const plan = planCatchup(
      [item('r', 'reviews', 10), item('f', 'focus', 20), item('c', 'curriculum', 30)],
      { now: NOW, dailyCap: 3, deliveredToday: 2 },
    )
    expect(plan.deliveries).toHaveLength(1)
    expect(plan.deliveredTodayAfter).toBe(3)
    expect(plan.dropped.map((d) => d.reason)).toEqual(['cap', 'cap'])
  })

  it('orders by category, not by time', () => {
    const plan = planCatchup(
      [item('later-focus', 'focus', 5), item('earlier-review', 'reviews', 60)],
      {
        now: NOW,
        dailyCap: 10,
      },
    )
    expect(plan.deliveries.map((d) => d.item.category)).toEqual(['reviews', 'focus'])
  })

  it('says in the body that it is a summary of what was missed', () => {
    const plan = planCatchup([item('a', 'reviews', 10), item('b', 'reviews', 20)], {
      now: NOW,
      dailyCap: 10,
    })
    expect(plan.deliveries[0].body).toContain('Missed while you were away')
    expect(plan.deliveries[0].body).toContain('and 1 more')
    expect(catchupBody(1, 'Review')).toBe('Missed while you were away: Review')
  })

  it('uses the local day, so one instant is two different days in two zones', () => {
    // 02:00Z is 04:00 in a UTC+2 zone and 21:00 the previous evening in a UTC-5 zone.
    const nearMidnight = '2026-12-02T02:00:00.000Z'
    const due = new Date(Date.parse(nearMidnight) - 10 * 60_000).toISOString()
    const missed = [{ id: 'a', category: 'reviews' as const, scheduledAtIso: due, title: 'a' }]
    const east = planCatchup(missed, { now: nearMidnight, dailyCap: 10, offsetMinutes: -120 })
    const west = planCatchup(missed, { now: nearMidnight, dailyCap: 10, offsetMinutes: 300 })
    expect(east.dayKey).toBe('2026-12-02')
    expect(west.dayKey).toBe('2026-12-01')
  })

  it('returns nothing for an empty list', () => {
    const plan = planCatchup([], { now: NOW, dailyCap: 10 })
    expect(plan.deliveries).toEqual([])
    expect(plan.dropped).toEqual([])
    expect(plan.deliveredTodayAfter).toBe(0)
  })
})
