import { describe, expect, it } from 'vitest'
import {
  alreadyDelivered,
  completeOps,
  everyDay,
  holdDecision,
  localParts,
  pruneDeliveries,
  quietWindowEnd,
  reminderTime,
  rescheduleOps,
  summarizeSocial,
  validateReminder,
  DELIVERY_RECORD_MS,
} from '../src/study-plan-rules/reminders'

const MIN = 60_000
// 2026-12-02 is a Wednesday. Cairo is UTC+2 in December.
const utc = (h: number, m = 0, day = 2) => Date.UTC(2026, 11, day, h, m)

describe('reminder timing (PLN-141)', () => {
  it('computes offsets and absolute times', () => {
    expect(reminderTime({ kind: 'offset', minutes: 30 }, 100 * MIN)).toBe(70 * MIN)
    expect(reminderTime({ kind: 'absolute', at: 5 }, 100 * MIN)).toBe(5)
    expect(reminderTime({ kind: 'offset', minutes: 7 as never }, 100 * MIN)).toBeNull()
    expect(reminderTime({ kind: 'absolute', at: Number.NaN }, 100 * MIN)).toBeNull()
  })

  it('refuses a reminder that has already passed, with the reason', () => {
    expect(validateReminder({ kind: 'offset', minutes: 60 }, 100 * MIN, 50 * MIN)).toEqual({
      ok: false,
      reason: 'past_reminder',
    })
    expect(validateReminder({ kind: 'offset', minutes: 10 }, 100 * MIN, 50 * MIN)).toEqual({
      ok: true,
      fireAt: 90 * MIN,
    })
  })

  it('never fires for a block in the past', () => {
    expect(validateReminder({ kind: 'absolute', at: 200 * MIN }, 100 * MIN, 150 * MIN)).toEqual({
      ok: false,
      reason: 'past_item',
    })
  })

  it('cancels the old notification before scheduling the moved one', () => {
    const old = { itemId: 'i', notificationId: 'n1', fireAt: 5 }
    expect(rescheduleOps(old, 'i', 9)).toEqual([
      { op: 'cancel', notificationId: 'n1' },
      { op: 'schedule', itemId: 'i', fireAt: 9 },
    ])
    expect(rescheduleOps(null, 'i', 9)).toEqual([{ op: 'schedule', itemId: 'i', fireAt: 9 }])
    expect(rescheduleOps(old, 'i', null)).toEqual([{ op: 'cancel', notificationId: 'n1' }])
  })

  it('cancels on completion', () => {
    expect(completeOps({ itemId: 'i', notificationId: 'n1', fireAt: 5 })).toEqual([
      { op: 'cancel', notificationId: 'n1' },
    ])
    expect(completeOps(null)).toEqual([])
  })

  it('detects a duplicate delivery and prunes after seven days', () => {
    const recs = [
      { itemId: 'a', fireAt: 1, deliveredAt: 1_000 },
      { itemId: 'b', fireAt: 2, deliveredAt: 1_000 + DELIVERY_RECORD_MS },
    ]
    expect(alreadyDelivered(recs, 'a', 1)).toBe(true)
    expect(alreadyDelivered(recs, 'a', 2)).toBe(false)
    expect(pruneDeliveries(recs, 1_000 + DELIVERY_RECORD_MS)).toEqual([recs[1]])
  })
})

describe('quiet hours (PLN-142)', () => {
  const night = everyDay({ startMin: 22 * 60, endMin: 7 * 60 })
  const tz = 'Africa/Cairo'

  it('reads local parts in a zone', () => {
    expect(localParts(utc(21, 30), tz)).toEqual({ weekday: 3, minutes: 23 * 60 + 30 })
  })

  it('finds the end of a window that crosses midnight, from either side', () => {
    // 23:30 Cairo Wednesday, window ends 07:00 Thursday = 05:00 UTC.
    expect(quietWindowEnd(utc(21, 30), night, tz)).toBe(utc(5, 0, 3))
    // 03:00 Cairo Wednesday = 01:00 UTC, still inside Tuesday night's window.
    expect(quietWindowEnd(utc(1, 0), night, tz)).toBe(utc(5, 0))
    expect(quietWindowEnd(utc(10, 0), night, tz)).toBeNull()
  })

  it('handles a same-day window and respects missing weekdays', () => {
    const lunch = { 3: { startMin: 12 * 60, endMin: 13 * 60 } } as const
    expect(quietWindowEnd(utc(10, 30), lunch, tz)).toBe(utc(11, 0))
    expect(quietWindowEnd(utc(10, 30, 3), lunch, tz)).toBeNull()
  })

  it('never applies a default window', () => {
    expect(quietWindowEnd(utc(21, 30), null, tz)).toBeNull()
    expect(
      holdDecision({
        fireAt: utc(21, 30),
        itemStart: utc(22),
        urgency: 'normal',
        hours: null,
        timeZone: tz,
      }),
    ).toEqual({ action: 'deliver' })
  })

  it('holds a reminder until the window ends, with a note', () => {
    expect(
      holdDecision({
        fireAt: utc(21, 30),
        itemStart: utc(9, 0, 3),
        urgency: 'normal',
        hours: night,
        timeZone: tz,
      }),
    ).toEqual({
      action: 'hold',
      until: utc(5, 0, 3),
      note: 'held-by-quiet-hours',
    })
  })

  it('drops a held reminder whose item has already started', () => {
    expect(
      holdDecision({
        fireAt: utc(21, 30),
        itemStart: utc(22, 0),
        urgency: 'normal',
        hours: night,
        timeZone: tz,
      }),
    ).toEqual({
      action: 'skip',
      reason: 'item-already-started',
    })
  })

  it('never holds security, sync-decision or data-loss notices', () => {
    for (const urgency of ['security', 'sync-decision', 'data-loss'] as const) {
      expect(
        holdDecision({
          fireAt: utc(21, 30),
          itemStart: utc(23),
          urgency,
          hours: night,
          timeZone: tz,
        }),
      ).toEqual({ action: 'deliver' })
    }
  })

  it('follows the zone it is given', () => {
    // The same instant is outside quiet hours in UTC.
    expect(quietWindowEnd(utc(21, 30), night, 'UTC')).toBeNull()
  })

  it('summarizes muted social notices once', () => {
    expect(summarizeSocial(0)).toEqual({ summary: false, count: 0 })
    expect(summarizeSocial(4)).toEqual({ summary: true, count: 4 })
  })
})
