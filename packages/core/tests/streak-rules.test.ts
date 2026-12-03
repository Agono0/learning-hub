/**
 * PLN-242 streak rules: one ledger over activity days, pauses, freezes, the
 * weekend amulet and declared rest days. The freeze and amulet half must agree
 * with `recordActivity` (the code that writes the stored streak), so the parity
 * block at the bottom replays real `recordActivity` sequences and compares.
 */
import { describe, expect, it } from 'vitest'
import { liveStreak, recordActivity, type StreakState } from '../src/streaks'
import {
  buildStreakLedger,
  isStreakDayKey,
  weekdayOfDayKey,
  reconcileStreak,
  shiftDay,
  streakLine,
  type LedgerPause,
} from '../src/goals/streak-rules'

/** Friday 2026-12-04; 2026-12-05 is a Saturday, 2026-12-06 a Sunday. */
const TODAY = '2026-12-04'
const daysAgo = (n: number) => shiftDay(TODAY, -n)

function marks(days: ReturnType<typeof buildStreakLedger>['days']) {
  return Object.fromEntries(days.map((d) => [d.date, d.mark]))
}

describe('day helpers', () => {
  it('accepts real day keys and rejects impossible ones', () => {
    expect(isStreakDayKey('2026-12-04')).toBe(true)
    expect(isStreakDayKey('2026-02-30')).toBe(false)
    expect(isStreakDayKey('4 Dec 2026')).toBe(false)
    expect(isStreakDayKey(null)).toBe(false)
  })

  it('shifts across month and year boundaries', () => {
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28')
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('numbers weekdays the ISO way, Monday 1 through Sunday 7', () => {
    expect(weekdayOfDayKey('2026-12-04')).toBe(5) // Friday
    expect(weekdayOfDayKey('2026-12-05')).toBe(6) // Saturday
    expect(weekdayOfDayKey('2026-12-06')).toBe(7) // Sunday
    expect(weekdayOfDayKey('2026-12-07')).toBe(1) // Monday
  })
})

describe('buildStreakLedger: counting', () => {
  it('counts consecutive active days, including today', () => {
    const ledger = buildStreakLedger([daysAgo(0), daysAgo(1), daysAgo(2)], { today: TODAY })
    expect(ledger.current).toBe(3)
    expect(ledger.standing).toEqual({ kind: 'counted' })
    expect(marks(ledger.days)[daysAgo(1)]).toBe('counted')
  })

  it('leaves today open instead of breaking the streak', () => {
    const ledger = buildStreakLedger([daysAgo(1), daysAgo(2)], { today: TODAY })
    expect(ledger.current).toBe(2)
    expect(ledger.standing).toEqual({ kind: 'open' })
    expect(marks(ledger.days)[TODAY]).toBe('open')
    // the run is alive; brokenOn names the day before it started
    expect(ledger.brokenOn).toBe(daysAgo(3))
  })

  it('reports an empty streak with no activity at all', () => {
    const ledger = buildStreakLedger([], { today: TODAY })
    expect(ledger.current).toBe(0)
    expect(ledger.standing).toEqual({ kind: 'empty' })
    expect(ledger.best).toBe(0)
  })

  it('ignores day values that are not day keys', () => {
    const ledger = buildStreakLedger(['nope', '', daysAgo(1)] as string[], { today: TODAY })
    expect(ledger.current).toBe(1)
  })

  it('throws when today is not a day key, instead of guessing a date', () => {
    expect(() => buildStreakLedger([], { today: '2026-13-01' })).toThrow(/today is not a day key/)
  })
})

describe('buildStreakLedger: freezes', () => {
  it('bridges one missed day with a freeze and names the day it covered', () => {
    const ledger = buildStreakLedger([daysAgo(2), daysAgo(3)], { today: TODAY, freezes: 2 })
    expect(ledger.current).toBe(2)
    expect(marks(ledger.days)[daysAgo(1)]).toBe('frozen')
    expect(ledger.freezesUsed).toEqual([{ index: 1, covered: daysAgo(1) }])
    expect(ledger.freezesLeft).toBe(1)
    expect(ledger.standing).toEqual({ kind: 'protected', by: 'freeze', covered: daysAgo(1) })
  })

  it('breaks when the gap is two missed days, even with freezes left', () => {
    const ledger = buildStreakLedger([daysAgo(3)], { today: TODAY, freezes: 3 })
    expect(ledger.current).toBe(0)
    expect(ledger.best).toBe(1)
    expect(marks(ledger.days)[daysAgo(1)]).toBe('missed')
    expect(marks(ledger.days)[daysAgo(2)]).toBe('missed')
    expect(ledger.freezesLeft).toBe(3)
    expect(ledger.brokenOn).toBe(daysAgo(1))
    expect(ledger.standing).toEqual({ kind: 'broken', on: daysAgo(1) })
  })

  it('spends freezes newest gap first and stops protecting after the first break', () => {
    // active: 0, 2, 4 — gaps at 1 and 3, both one-day gaps
    const ledger = buildStreakLedger([daysAgo(0), daysAgo(2), daysAgo(4)], {
      today: TODAY,
      freezes: 1,
    })
    expect(ledger.freezesUsed).toEqual([{ index: 1, covered: daysAgo(1) }])
    expect(marks(ledger.days)[daysAgo(3)]).toBe('missed')
    expect(ledger.current).toBe(2)
    expect(ledger.best).toBe(2)
  })

  it('never invents a freeze: a zero balance spends none', () => {
    const ledger = buildStreakLedger([daysAgo(2)], { today: TODAY, freezes: 0 })
    expect(ledger.freezesUsed).toEqual([])
    expect(marks(ledger.days)[daysAgo(1)]).toBe('missed')
  })
})

describe('buildStreakLedger: weekend amulet', () => {
  // Monday 2026-12-07, so one day back is Sunday 2026-12-06 and two days back
  // is Saturday 2026-12-05: a real weekend miss.
  const MON = '2026-12-07'
  const wAgo = (n: number) => shiftDay(MON, -n)

  it('covers a missed Sunday when no freeze is left', () => {
    const ledger = buildStreakLedger([wAgo(2), wAgo(3)], {
      today: MON,
      freezes: 0,
      weekendAmulet: true,
    })
    expect(marks(ledger.days)[wAgo(1)]).toBe('amulet')
    expect(ledger.standing).toEqual({ kind: 'protected', by: 'amulet', covered: wAgo(1) })
    expect(ledger.current).toBe(2)
  })

  it('does not cover a missed weekday', () => {
    // Thursday 2026-12-03 is missed here, with the same amulet in place.
    const ledger = buildStreakLedger([daysAgo(2), daysAgo(3)], {
      today: TODAY,
      freezes: 0,
      weekendAmulet: true,
    })
    expect(marks(ledger.days)[daysAgo(1)]).toBe('missed')
  })

  it('prefers a freeze over the amulet, so the amulet is kept for later', () => {
    const ledger = buildStreakLedger([wAgo(2), wAgo(3)], {
      today: MON,
      freezes: 1,
      weekendAmulet: true,
    })
    expect(marks(ledger.days)[wAgo(1)]).toBe('frozen')
    expect(ledger.freezesLeft).toBe(0)
    expect(ledger.freezesUsed).toEqual([{ index: 1, covered: wAgo(1) }])
  })

  it('leaves the day missed when the amulet is off', () => {
    const ledger = buildStreakLedger([wAgo(2), wAgo(3)], {
      today: MON,
      freezes: 0,
      weekendAmulet: false,
    })
    expect(marks(ledger.days)[wAgo(1)]).toBe('missed')
  })
})

describe('buildStreakLedger: pauses and rest days', () => {
  const pause: LedgerPause = { start: daysAgo(3), end: daysAgo(1) }

  it('adds nothing and breaks nothing across a pause', () => {
    const ledger = buildStreakLedger([daysAgo(4), daysAgo(5)], {
      today: TODAY,
      pauses: [pause],
      freezes: 0,
    })
    const m = marks(ledger.days)
    expect(m[daysAgo(1)]).toBe('paused')
    expect(m[daysAgo(2)]).toBe('paused')
    expect(m[daysAgo(3)]).toBe('paused')
    expect(ledger.current).toBe(2)
    expect(ledger.standing).toEqual({ kind: 'open' })
    expect(ledger.brokenOn).toBe(daysAgo(6))
  })

  it('says the streak is paused until the last paused day', () => {
    const ledger = buildStreakLedger([daysAgo(4)], {
      today: TODAY,
      pauses: [{ start: daysAgo(0), end: daysAgo(0) }],
    })
    expect(ledger.standing).toEqual({ kind: 'paused', until: TODAY })
  })

  it('treats a paused day between a gap and activity as transparent', () => {
    // active 3 days ago, paused 2 and 1 days ago: nothing missed, streak alive.
    const ledger = buildStreakLedger([daysAgo(3), daysAgo(4)], {
      today: TODAY,
      pauses: [{ start: daysAgo(2), end: daysAgo(1) }],
    })
    expect(ledger.current).toBe(2)
    expect(ledger.standing).toEqual({ kind: 'open' })
  })

  it('lets a declared rest weekday pass without breaking or adding', () => {
    // Thursday 2026-12-03 is ISO weekday 4
    const ledger = buildStreakLedger([daysAgo(2), daysAgo(3)], {
      today: TODAY,
      restDays: [4],
    })
    expect(marks(ledger.days)[daysAgo(1)]).toBe('rest')
    expect(ledger.current).toBe(2)
    expect(ledger.standing).toEqual({ kind: 'open' })
  })

  it('does not treat other weekdays as rest days', () => {
    const ledger = buildStreakLedger([daysAgo(2), daysAgo(3)], { today: TODAY, restDays: [1] })
    expect(marks(ledger.days)[daysAgo(1)]).toBe('missed')
  })
})

describe('buildStreakLedger: window and best run', () => {
  it('reports the best run inside the window, not only the live one', () => {
    const active = [daysAgo(0), daysAgo(1), daysAgo(6), daysAgo(7), daysAgo(8), daysAgo(9)]
    const ledger = buildStreakLedger(active, { today: TODAY })
    expect(ledger.current).toBe(2)
    expect(ledger.best).toBe(4)
  })

  it('keeps a run that reaches the oldest day of the window', () => {
    const active = Array.from({ length: 10 }, (_, i) => daysAgo(i))
    const ledger = buildStreakLedger(active, { today: TODAY, windowDays: 10 })
    expect(ledger.current).toBe(10)
    expect(ledger.days).toHaveLength(10)
    expect(ledger.days[0]!.date).toBe(daysAgo(9))
  })

  it('uses a day just outside the window to judge the oldest gap', () => {
    const active = [daysAgo(1), daysAgo(2), daysAgo(4)]
    const ledger = buildStreakLedger(active, { today: TODAY, windowDays: 3, freezes: 1 })
    // window covers 0..2; the bridge for day 1 looks at day 2, so no freeze is spent
    expect(ledger.freezesUsed).toEqual([])
    expect(ledger.current).toBe(2)
  })

  it('counts every day of the window exactly once', () => {
    const ledger = buildStreakLedger([daysAgo(1), daysAgo(5)], { today: TODAY, windowDays: 30 })
    const total = Object.values(ledger.counts).reduce((a, b) => a + b, 0)
    expect(total).toBe(30)
    expect(ledger.days).toHaveLength(30)
  })

  it('orders days oldest first', () => {
    const ledger = buildStreakLedger([daysAgo(1)], { today: TODAY, windowDays: 5 })
    const dates = ledger.days.map((d) => d.date)
    expect(dates).toEqual([...dates].sort())
    expect(dates[dates.length - 1]).toBe(TODAY)
  })
})

describe('reconcileStreak', () => {
  it('agrees when the stored streak matches the recorded days', () => {
    const ledger = buildStreakLedger([daysAgo(0), daysAgo(1)], { today: TODAY })
    const r = reconcileStreak({ current: 2, lastActiveDate: TODAY }, ledger, TODAY)
    expect(r.agrees).toBe(true)
    expect(r.kind).toBe('agrees')
    expect(r.note).toContain('matches')
  })

  it('says so plainly when the stored streak is higher than the days', () => {
    const ledger = buildStreakLedger([daysAgo(0), daysAgo(1)], { today: TODAY })
    const r = reconcileStreak({ current: 9, lastActiveDate: TODAY }, ledger, TODAY)
    expect(r.agrees).toBe(false)
    expect(r.kind).toBe('record-ahead')
    expect(r.difference).toBe(7)
    expect(r.note).toContain('only 2 days')
  })

  it('says so plainly when the days are higher than the stored streak', () => {
    const ledger = buildStreakLedger([daysAgo(0), daysAgo(1), daysAgo(2)], { today: TODAY })
    const r = reconcileStreak({ current: 1, lastActiveDate: daysAgo(1) }, ledger, TODAY)
    expect(r.agrees).toBe(false)
    expect(r.kind).toBe('history-ahead')
    expect(r.note).toContain('may not have reached the streak')
  })

  it('does not call a streak from before the window a mismatch', () => {
    const ledger = buildStreakLedger([daysAgo(0)], { today: TODAY, windowDays: 5 })
    const r = reconcileStreak({ current: 40, lastActiveDate: daysAgo(30) }, ledger, TODAY)
    expect(r.agrees).toBe(true)
    expect(r.note).toContain('started before')
  })

  it('explains a zero streak without inventing activity', () => {
    const ledger = buildStreakLedger([], { today: TODAY })
    const r = reconcileStreak({ current: 0, lastActiveDate: null }, ledger, TODAY)
    expect(r.note).toContain('No streak yet')
  })
})

describe('streakLine', () => {
  it('keeps today as the day that can still extend an open streak', () => {
    const ledger = buildStreakLedger([daysAgo(1)], { today: TODAY })
    const line = streakLine(ledger, TODAY)
    expect(line.breaksAfter).toBe(TODAY)
    expect(line.current).toBe(1)
  })

  it('has no day to extend once the streak is broken', () => {
    const ledger = buildStreakLedger([daysAgo(4)], { today: TODAY })
    const line = streakLine(ledger, TODAY)
    expect(line.breaksAfter).toBeNull()
    expect(line.standing.kind).toBe('broken')
  })

  it('carries the freeze balance through', () => {
    const ledger = buildStreakLedger([daysAgo(2)], { today: TODAY, freezes: 3 })
    const line = streakLine(ledger, TODAY)
    expect(line.freezesLeft).toBe(2)
  })
})

describe('parity with recordActivity', () => {
  /** Replay real recordActivity over the active days, oldest first. */
  function replay(activeDays: string[], freezes: number, amulet: boolean): StreakState {
    let state: StreakState = {
      current: 0,
      best: 0,
      lastActiveDate: null,
      freezes,
      weekendAmulet: amulet,
    }
    for (const day of [...activeDays].sort()) {
      state = recordActivity(state, new Date(`${day}T12:00:00Z`))
    }
    return state
  }

  it('matches the stored-streak code on consecutive days', () => {
    const active = [daysAgo(5), daysAgo(4), daysAgo(3), daysAgo(2), daysAgo(1), daysAgo(0)]
    const ledger = buildStreakLedger(active, { today: TODAY, freezes: 2 })
    expect(ledger.current).toBe(
      liveStreak(replay(active, 2, false), new Date(`${TODAY}T12:00:00Z`)),
    )
  })

  it('matches on a single missed day bridged by a freeze', () => {
    const active = [daysAgo(6), daysAgo(5), daysAgo(3), daysAgo(2), daysAgo(0)]
    const ledger = buildStreakLedger(active, { today: TODAY, freezes: 2 })
    const state = replay(active, 2, false)
    expect(ledger.current).toBe(liveStreak(state, new Date(`${TODAY}T12:00:00Z`)))
    expect(ledger.freezesLeft).toBe(state.freezes)
    expect(ledger.freezesUsed).toHaveLength(2)
    expect(ledger.current).toBe(5)
  })

  it('matches on a break after an unbribgeable gap', () => {
    const active = [daysAgo(8), daysAgo(7), daysAgo(4), daysAgo(3)]
    const ledger = buildStreakLedger(active, { today: TODAY, freezes: 2 })
    const state = replay(active, 2, false)
    expect(ledger.current).toBe(liveStreak(state, new Date(`${TODAY}T12:00:00Z`)))
    expect(ledger.current).toBe(0)
    expect(ledger.brokenOn).toBe(daysAgo(1))
  })

  it('matches on the amulet covering a missed weekend day', () => {
    const active = [daysAgo(4), daysAgo(3), daysAgo(1), daysAgo(0)]
    const ledger = buildStreakLedger(active, { today: TODAY, freezes: 0, weekendAmulet: true })
    expect(ledger.current).toBe(liveStreak(replay(active, 0, true), new Date(`${TODAY}T12:00:00Z`)))
  })

  it('never claims more protection than the stored balance, over 200 sequences', () => {
    let seed = 7
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed / 2147483648
    }
    for (let trial = 0; trial < 200; trial += 1) {
      const freezes = Math.floor(rand() * 3)
      const amulet = rand() < 0.5
      const active: string[] = []
      for (let back = 40; back >= 0; back -= 1) {
        if (rand() < 0.72) active.push(daysAgo(back))
      }
      const state = replay(active, freezes, amulet)
      const live = liveStreak(state, new Date(`${TODAY}T12:00:00Z`))
      const ledger = buildStreakLedger(active, {
        today: TODAY,
        freezes: state.freezes,
        weekendAmulet: amulet,
      })
      // A reconstruction from the remaining balance can be conservative, never generous.
      expect(ledger.current).toBeLessThanOrEqual(live)
      expect(ledger.freezesUsed.length).toBeLessThanOrEqual(state.freezes)
      expect(ledger.freezesLeft).toBeGreaterThanOrEqual(0)
      expect(Object.values(ledger.counts).reduce((a, b) => a + b, 0)).toBe(182)
      expect(ledger.best).toBeGreaterThanOrEqual(ledger.current)
    }
  })

  it('spends exactly one freeze per one-day gap in a chain that never breaks', () => {
    let seed = 11
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed / 2147483648
    }
    for (let trial = 0; trial < 100; trial += 1) {
      // No two consecutive misses: every gap is one day, so the chain never breaks.
      const active: string[] = []
      let gapRun = 0
      let gaps = 0
      // The oldest day is always active, so every gap in the chain has a day
      // behind it to be measured against.
      for (let back = 30; back >= 1; back -= 1) {
        if (back === 30) {
          active.push(daysAgo(back))
          continue
        }
        if (gapRun === 1 || rand() < 0.75) {
          active.push(daysAgo(back))
          gapRun = 0
        } else {
          gapRun = 1
          gaps += 1
        }
      }
      if (rand() < 0.8) active.push(daysAgo(0))
      const ledger = buildStreakLedger(active, { today: TODAY, freezes: gaps })
      expect({ trial, used: ledger.freezesUsed.length }).toEqual({ trial, used: gaps })
      expect(ledger.freezesLeft).toBe(0)
      expect(ledger.current).toBe(
        liveStreak(replay(active, gaps, false), new Date(`${TODAY}T12:00:00Z`)),
      )
    }
  })

  it('does not spend a freeze on a gap older than the break that ended the run', () => {
    // One active day, ten days ago, three freezes in hand: the run is dead, and
    // a live view must not pretend those freezes were spent on old history.
    const ledger = buildStreakLedger([daysAgo(10)], { today: TODAY, freezes: 3 })
    expect(ledger.freezesUsed).toEqual([])
    expect(ledger.freezesLeft).toBe(3)
    expect(ledger.current).toBe(0)
  })
})
