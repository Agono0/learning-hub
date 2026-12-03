import { describe, expect, it } from 'vitest'
import {
  DEFAULT_FOCUS_GOAL_SETTINGS,
  MIN_BLOCK_MINUTES,
  dayGoalProgress,
  focusedMinutesOn,
  goalMinutesForDay,
  normalizeFocusGoalSettings,
  weekGoalProgress,
  type FocusGoalSettings,
} from '../src/focus-goal'

/** 2026-12-03 is a Thursday (weekday 4); the week runs Mon 30 Nov - Sun 6 Dec 2026. */
const TODAY = '2026-12-03'

const settings = (patch: Partial<FocusGoalSettings> = {}): FocusGoalSettings => ({
  dailyMinutes: 90,
  blockMinutes: 25,
  restDays: [],
  ...patch,
})

/** One record helper: minutes on a date key. */
const rec = (localDate: string, minutes: number) => ({
  localDate,
  focusedSeconds: Math.round(minutes * 60),
})

describe('normalizeFocusGoalSettings', () => {
  it('sorts and de-duplicates rest days', () => {
    expect(
      normalizeFocusGoalSettings({ dailyMinutes: 60, blockMinutes: 25, restDays: [5, 1, 5] }),
    ).toEqual({ dailyMinutes: 60, blockMinutes: 25, restDays: [1, 5] })
  })

  it('accepts 0 minutes as "no goal" and keeps it', () => {
    expect(normalizeFocusGoalSettings({ dailyMinutes: 0, blockMinutes: 25, restDays: [] })).toEqual(
      {
        dailyMinutes: 0,
        blockMinutes: 25,
        restDays: [],
      },
    )
  })

  it('falls back to the defaults on a bad shape, a bad weekday or a negative goal', () => {
    for (const bad of [
      null,
      {},
      { dailyMinutes: -5 },
      { dailyMinutes: 90, blockMinutes: 2 },
      { dailyMinutes: 90, blockMinutes: 25, restDays: [0, 8] },
      { dailyMinutes: 90.5, blockMinutes: 25 },
    ]) {
      expect(normalizeFocusGoalSettings(bad)).toEqual({
        ...DEFAULT_FOCUS_GOAL_SETTINGS,
        restDays: [],
      })
    }
  })

  it('rejects a goal above 600 minutes and a block below 5', () => {
    expect(
      normalizeFocusGoalSettings({ dailyMinutes: 601, blockMinutes: 25, restDays: [] })
        .dailyMinutes,
    ).toBe(DEFAULT_FOCUS_GOAL_SETTINGS.dailyMinutes)
    expect(
      normalizeFocusGoalSettings({ dailyMinutes: 90, blockMinutes: 4, restDays: [] }).blockMinutes,
    ).toBe(DEFAULT_FOCUS_GOAL_SETTINGS.blockMinutes)
  })

  it('returns a fresh restDays array, so a caller cannot mutate the defaults', () => {
    const a = normalizeFocusGoalSettings(null)
    a.restDays.push(3)
    expect(normalizeFocusGoalSettings(null).restDays).toEqual([])
  })
})

describe('goalMinutesForDay', () => {
  it('returns the daily goal on a working day', () => {
    expect(goalMinutesForDay(settings(), 4)).toBe(90)
  })

  it('returns 0 on a rest day', () => {
    expect(goalMinutesForDay(settings({ restDays: [4] }), 4)).toBe(0)
  })

  it('returns 0 when the goal is off, rest day or not', () => {
    expect(goalMinutesForDay(settings({ dailyMinutes: 0 }), 4)).toBe(0)
    expect(goalMinutesForDay(settings({ dailyMinutes: 0, restDays: [4] }), 4)).toBe(0)
  })

  it('is not affected by another day being a rest day', () => {
    expect(goalMinutesForDay(settings({ restDays: [5] }), 4)).toBe(90)
  })
})

describe('focusedMinutesOn', () => {
  it('sums every session on the same local date', () => {
    expect(focusedMinutesOn([rec(TODAY, 25), rec(TODAY, 20), rec('2026-12-02', 40)], TODAY)).toBe(
      45,
    )
  })

  it('floors partial minutes instead of rounding up', () => {
    expect(
      focusedMinutesOn(
        [
          { localDate: TODAY, focusedSeconds: 59 },
          { localDate: TODAY, focusedSeconds: 1 },
        ],
        TODAY,
      ),
    ).toBe(1)
  })

  it('counts a record only on its own stored local date', () => {
    // A session that started at 23:40 belongs to its start date (AMB-907 rule 1).
    expect(focusedMinutesOn([rec('2026-12-02', 50)], TODAY)).toBe(0)
  })

  it('is 0 for an empty history', () => {
    expect(focusedMinutesOn([], TODAY)).toBe(0)
  })
})

describe('dayGoalProgress', () => {
  it('reports what is left, the ratio and the blocks still to run', () => {
    const p = dayGoalProgress({ records: [rec(TODAY, 25)], todayKey: TODAY, settings: settings() })
    expect(p).toMatchObject({
      enabled: true,
      restDay: false,
      focusedMinutes: 25,
      goalMinutes: 90,
      remainingMinutes: 65,
      met: false,
      overMinutes: 0,
      plannedBlocks: 4,
      blocksRemaining: 2,
      nextBlockMinutes: 25,
    })
    expect(p.ratio).toBeCloseTo(25 / 90, 10)
  })

  it('reads met exactly at the goal, with nothing left to plan', () => {
    const p = dayGoalProgress({ records: [rec(TODAY, 90)], todayKey: TODAY, settings: settings() })
    expect(p).toMatchObject({
      met: true,
      remainingMinutes: 0,
      ratio: 1,
      overMinutes: 0,
      blocksRemaining: 0,
      nextBlockMinutes: 0,
    })
  })

  it('caps the ratio at 1 and states the surplus once', () => {
    const p = dayGoalProgress({ records: [rec(TODAY, 150)], todayKey: TODAY, settings: settings() })
    expect(p.ratio).toBe(1)
    expect(p.overMinutes).toBe(60)
    expect(p.met).toBe(true)
    expect(p.nextBlockMinutes).toBe(0)
  })

  it('offers the remainder as the next block when it is shorter than the block length', () => {
    const p = dayGoalProgress({
      records: [rec(TODAY, 75)],
      todayKey: TODAY,
      settings: settings({ dailyMinutes: 90, blockMinutes: 25 }),
    })
    expect(p.remainingMinutes).toBe(15)
    expect(p.blocksRemaining).toBe(0)
    expect(p.nextBlockMinutes).toBe(15)
  })

  it('offers no block when the remainder is shorter than the smallest useful block', () => {
    const p = dayGoalProgress({
      records: [rec(TODAY, 88)],
      todayKey: TODAY,
      settings: settings({ dailyMinutes: 90 }),
    })
    expect(p.remainingMinutes).toBe(2)
    expect(p.nextBlockMinutes).toBe(0)
    expect(p.remainingMinutes).toBeLessThan(MIN_BLOCK_MINUTES)
  })

  it('offers exactly one minimum block when that is all that is left', () => {
    const p = dayGoalProgress({
      records: [rec(TODAY, 85)],
      todayKey: TODAY,
      settings: settings({ dailyMinutes: 90 }),
    })
    expect(p.nextBlockMinutes).toBe(MIN_BLOCK_MINUTES)
  })

  it('reads a rest day as no goal and never as a miss', () => {
    const p = dayGoalProgress({
      records: [],
      todayKey: TODAY,
      settings: settings({ restDays: [4] }),
    })
    expect(p).toMatchObject({
      enabled: true,
      restDay: true,
      goalMinutes: 0,
      remainingMinutes: 0,
      met: false,
      plannedBlocks: 0,
      blocksRemaining: 0,
      nextBlockMinutes: 0,
    })
  })

  it('counts minutes still recorded on a rest day, without making it met', () => {
    const p = dayGoalProgress({
      records: [rec(TODAY, 40)],
      todayKey: TODAY,
      settings: settings({ restDays: [4] }),
    })
    expect(p.focusedMinutes).toBe(40)
    expect(p.met).toBe(false)
    expect(p.overMinutes).toBe(0)
  })

  it('reads a goal of 0 as off, not as a zero target', () => {
    const p = dayGoalProgress({
      records: [],
      todayKey: TODAY,
      settings: settings({ dailyMinutes: 0 }),
    })
    expect(p).toMatchObject({
      enabled: false,
      restDay: false,
      goalMinutes: 0,
      ratio: 0,
      met: false,
      plannedBlocks: 0,
      nextBlockMinutes: 0,
    })
  })

  it('ignores other days and other weeks', () => {
    const p = dayGoalProgress({
      records: [rec('2026-11-20', 200), rec('2026-12-02', 45)],
      todayKey: TODAY,
      settings: settings(),
    })
    expect(p.focusedMinutes).toBe(0)
  })

  it('rounds planned blocks up, because half a block is still a block to run', () => {
    const p = dayGoalProgress({
      records: [],
      todayKey: TODAY,
      settings: settings({ dailyMinutes: 100, blockMinutes: 25 }),
    })
    expect(p.plannedBlocks).toBe(4)
    expect(p.blocksRemaining).toBe(4)
  })
})

describe('weekGoalProgress', () => {
  it('walks Monday to Sunday and marks the days after today as future', () => {
    const w = weekGoalProgress({ records: [], todayKey: TODAY, settings: settings() })
    expect(w.days.map((d) => d.key)).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ])
    expect(w.days.filter((d) => d.isFuture).map((d) => d.key)).toEqual([
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ])
    expect(w.todayIndex).toBe(3)
  })

  it('honours a different first day of the week', () => {
    const w = weekGoalProgress({
      records: [],
      todayKey: TODAY,
      settings: settings(),
      firstDayOfWeek: 7,
    })
    expect(w.days[0]!.key).toBe('2026-11-29')
    expect(w.days[6]!.key).toBe('2026-12-05')
    expect(w.todayIndex).toBe(4)
  })

  it('counts only days that are today or behind us toward the goal', () => {
    const w = weekGoalProgress({ records: [], todayKey: TODAY, settings: settings() })
    expect(w.goalDays).toBe(4)
    expect(w.goalMinutes).toBe(360)
    expect(w.focusedMinutes).toBe(0)
    expect(w.metDays).toBe(0)
  })

  it('leaves rest days out of the goal total and counts them separately', () => {
    const w = weekGoalProgress({
      records: [],
      todayKey: TODAY,
      settings: settings({ restDays: [1, 4] }),
    })
    // Mon (rest) and Thu (rest, today) carry no goal; Tue and Wed do.
    expect(w.restDays).toBe(2)
    expect(w.goalDays).toBe(2)
    expect(w.goalMinutes).toBe(180)
    expect(w.days[0]!.restDay).toBe(true)
    expect(w.days[3]!.restDay).toBe(true)
  })

  it('sums the week and counts the days met', () => {
    const w = weekGoalProgress({
      records: [rec('2026-11-30', 90), rec('2026-12-01', 30), rec(TODAY, 95)],
      todayKey: TODAY,
      settings: settings(),
    })
    expect(w.focusedMinutes).toBe(215)
    expect(w.metDays).toBe(2)
    expect(w.days[1]!.met).toBe(false)
    expect(w.days[3]!.met).toBe(true)
  })

  it('never counts a future day as met, even with a record on it', () => {
    const w = weekGoalProgress({
      records: [rec('2026-12-05', 200)],
      todayKey: TODAY,
      settings: settings(),
    })
    expect(w.days[5]!.met).toBe(true)
    expect(w.metDays).toBe(0)
    expect(w.focusedMinutes).toBe(0)
  })

  it('caps the week ratio at 1 when the week is already over its goal', () => {
    const w = weekGoalProgress({
      records: [
        rec('2026-11-30', 200),
        rec('2026-12-01', 200),
        rec('2026-12-02', 200),
        rec(TODAY, 200),
      ],
      todayKey: TODAY,
      settings: settings(),
    })
    expect(w.ratio).toBe(1)
    expect(w.focusedMinutes).toBe(800)
  })

  it('reads a week with the goal off as no goal at all', () => {
    const w = weekGoalProgress({
      records: [rec(TODAY, 60)],
      todayKey: TODAY,
      settings: settings({ dailyMinutes: 0 }),
    })
    expect(w.goalDays).toBe(0)
    expect(w.goalMinutes).toBe(0)
    expect(w.ratio).toBe(0)
    expect(w.metDays).toBe(0)
  })

  it('is stable: the same inputs give the same numbers twice', () => {
    const input = {
      records: [rec('2026-12-01', 40), rec(TODAY, 25)],
      todayKey: TODAY,
      settings: settings({ restDays: [7] }),
    }
    expect(weekGoalProgress(input)).toEqual(weekGoalProgress(input))
  })
})
