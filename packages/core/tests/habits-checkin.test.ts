import { describe, expect, it } from 'vitest'
import {
  LATE_NIGHT_END_HOUR,
  REPAIR_COOLDOWN_DAYS,
  REPAIR_MAX_DAYS,
  UNCHECK_WINDOW_MS,
  applyRepair,
  countedDate,
  habitStreak,
  repairOffer,
  uncheck,
} from '../src/habits/checkin'

const scheduled = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']

describe('habit check-in, streak and repair (AMB-301)', () => {
  it('counts a late night completion for the previous day only when enabled', () => {
    expect(LATE_NIGHT_END_HOUR).toBe(3)
    expect(countedDate({ localDate: '2026-12-02', localHour: 1, lateNight: true })).toEqual({
      date: '2026-12-01',
      lateNight: true,
    })
    expect(countedDate({ localDate: '2026-12-02', localHour: 1, lateNight: false })).toEqual({
      date: '2026-12-02',
      lateNight: false,
    })
    expect(countedDate({ localDate: '2026-12-02', localHour: 9, lateNight: true }).date).toBe(
      '2026-12-02',
    )
  })

  it('counts consecutive scheduled days and keeps the longest', () => {
    const result = habitStreak({
      scheduledDays: scheduled,
      entries: [
        { localDate: '2026-12-01', state: 'done' },
        { localDate: '2026-12-02', state: 'done' },
      ],
      today: '2026-12-02',
    })
    expect(result.current).toBe(2)
    expect(result.longest).toBe(2)
    const broken = habitStreak({
      scheduledDays: scheduled,
      entries: [
        { localDate: '2026-12-01', state: 'done' },
        { localDate: '2026-12-03', state: 'done' },
        { localDate: '2026-12-04', state: 'done' },
      ],
    })
    expect(broken.current).toBe(2)
    expect(broken.longest).toBe(2)
  })

  it('counts a repaired day as kept and marks it repaired', () => {
    const result = habitStreak({
      scheduledDays: scheduled,
      entries: [
        { localDate: '2026-12-01', state: 'done' },
        { localDate: '2026-12-02', state: 'repaired' },
        { localDate: '2026-12-03', state: 'done' },
      ],
      today: '2026-12-03',
    })
    expect(result.current).toBe(3)
    expect(result.repairedDays).toEqual(['2026-12-02'])
  })

  it('honours the late night counted date inside the streak', () => {
    const result = habitStreak({
      scheduledDays: ['2026-12-01', '2026-12-02'],
      entries: [{ localDate: '2026-12-02', state: 'done', countedFor: '2026-12-01' }],
      today: '2026-12-02',
    })
    expect(result.current).toBe(1)
  })

  it('offers repair once per thirty days for at most two days', () => {
    const nowMs = Date.parse('2026-12-10T12:00:00Z')
    expect(repairOffer({ missedScheduledDays: [], lastRepairAtMs: null, nowMs }).reason).toBe(
      'nothing-missed',
    )
    const offered = repairOffer({
      missedScheduledDays: ['2026-12-05', '2026-12-06', '2026-12-07'],
      lastRepairAtMs: null,
      nowMs,
    })
    expect(offered.available).toBe(true)
    expect(offered.maxDays).toBe(REPAIR_MAX_DAYS)
    expect(offered.days).toHaveLength(2)
    const cooled = repairOffer({
      missedScheduledDays: ['2026-12-05'],
      lastRepairAtMs: nowMs - 5 * 24 * 60 * 60 * 1_000,
      nowMs,
    })
    expect(cooled.available).toBe(false)
    expect(cooled.reason).toBe('cooldown')
    const after = repairOffer({
      missedScheduledDays: ['2026-12-05'],
      lastRepairAtMs: nowMs - REPAIR_COOLDOWN_DAYS * 24 * 60 * 60 * 1_000,
      nowMs,
    })
    expect(after.available).toBe(true)
  })

  it('marks repaired days as repaired, never done', () => {
    expect(applyRepair(['2026-12-05', '2026-12-06', '2026-12-07'])).toEqual([
      { localDate: '2026-12-05', state: 'repaired' },
      { localDate: '2026-12-06', state: 'repaired' },
    ])
  })

  it('reverts exactly inside 24 hours and records an edit after that', () => {
    const createdAtMs = Date.parse('2026-12-01T08:00:00Z')
    const entry = { localDate: '2026-12-01', state: 'done' as const, createdAtMs }
    expect(uncheck({ entry, nowMs: createdAtMs + UNCHECK_WINDOW_MS - 1 })).toEqual({
      reverted: true,
      recordedAsEdit: false,
      remove: true,
    })
    expect(uncheck({ entry, nowMs: createdAtMs + UNCHECK_WINDOW_MS + 1 })).toEqual({
      reverted: false,
      recordedAsEdit: true,
      remove: false,
    })
  })
})
