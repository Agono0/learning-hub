/**
 * Habit rules (spec 08 file 04): schedule matrix over 90 days, streak,
 * repair, skip, late night, stats, stacking, reminders and export.
 */
import { describe, expect, it } from 'vitest'
import {
  computeHabitStreak,
  canSkip,
  dateRange,
  decideReminder,
  effectiveCheckDate,
  findStackCycle,
  habitAdherence,
  habitEntriesToCsv,
  habitStats,
  habitTrend,
  habitWeekStart,
  inQuietHours,
  isDayOpen,
  isEntryLocked,
  isScheduledOn,
  mayAskPermissionAgain,
  missedDates,
  planDueReminders,
  planRepair,
  reminderText,
  reparentOnDelete,
  scheduledDates,
  shiftHabitDate,
  skipsInWindow,
  splitToday,
  targetReached,
  validateSchedule,
  validateStackAfter,
  validateTarget,
  type HabitContext,
  type HabitEntry,
  type HabitSchedule,
} from '../src/habits/index'

const START = '2026-09-01' // a Tuesday
const done = (d: string): HabitEntry => ({ localDate: d, state: 'done' })

describe('schedules (AMB-300)', () => {
  it('validates each type', () => {
    expect(validateSchedule({ type: 'daily' })).toEqual([])
    expect(validateSchedule({ type: 'weekdays', days: [] }).length).toBe(1)
    expect(validateSchedule({ type: 'timesPerWeek', times: 8 }).length).toBe(1)
    expect(validateSchedule({ type: 'everyNDays', n: 1, anchor: START }).length).toBe(1)
    expect(validateSchedule({ type: 'everyNDays', n: 3, anchor: START })).toEqual([])
    expect(validateTarget({ unit: 'minutes', value: 0 }).length).toBe(1)
    expect(validateTarget({ unit: 'pages', value: 1000 })).toEqual([])
  })
  it('computes due days across 90 days for each type', () => {
    const end = shiftHabitDate(START, 89)
    expect(scheduledDates({ type: 'daily' }, START, end)).toHaveLength(90)
    // Tuesdays and Thursdays: 90 days from a Tuesday = 13 Tuesdays + 13 Thursdays.
    const tt = scheduledDates({ type: 'weekdays', days: [2, 4] }, START, end)
    expect(tt).toHaveLength(26)
    expect(tt.every((d) => [2, 4].includes(new Date(`${d}T00:00:00Z`).getUTCDay()))).toBe(true)
    const every3 = scheduledDates({ type: 'everyNDays', n: 3, anchor: START }, START, end)
    expect(every3).toHaveLength(30)
    expect(every3[1]).toBe(shiftHabitDate(START, 3))
    expect(
      isScheduledOn({ type: 'everyNDays', n: 3, anchor: START }, shiftHabitDate(START, -3)),
    ).toBe(false)
  })
  it('week start follows the setting', () => {
    expect(habitWeekStart('2026-11-29', 1)).toBe('2026-11-23')
    expect(habitWeekStart('2026-11-29', 0)).toBe('2026-11-29')
    expect(habitWeekStart('2026-11-29', 6)).toBe('2026-11-28')
  })
  it('a target without a value counts when checked', () => {
    expect(targetReached(null, 1)).toBe(true)
    expect(targetReached({ unit: 'minutes', value: 20 }, 19)).toBe(false)
    expect(targetReached({ unit: 'minutes', value: 20 }, 20)).toBe(true)
  })
})

describe('streak (AMB-301)', () => {
  const ctx = (schedule: HabitSchedule, over: Partial<HabitContext> = {}): HabitContext => ({
    schedule,
    createdOn: START,
    ...over,
  })
  it('counts consecutive scheduled days, today pending never breaks', () => {
    const entries = ['2026-09-01', '2026-09-02', '2026-09-03'].map(done)
    expect(computeHabitStreak(ctx({ type: 'daily' }), entries, '2026-09-04')).toMatchObject({
      current: 3,
      longest: 3,
    })
  })
  it('a missed day resets, longest is kept', () => {
    const entries = ['2026-09-01', '2026-09-02', '2026-09-04'].map(done)
    const s = computeHabitStreak(ctx({ type: 'daily' }), entries, '2026-09-04')
    expect(s.current).toBe(1)
    expect(s.longest).toBe(2)
  })
  it('unscheduled days neither add nor break', () => {
    // Tue/Thu habit: done Tue 1, Thu 3, Tue 8 with the days between unscheduled.
    const entries = ['2026-09-01', '2026-09-03', '2026-09-08'].map(done)
    const s = computeHabitStreak(ctx({ type: 'weekdays', days: [2, 4] }), entries, '2026-09-09')
    expect(s.current).toBe(3)
  })
  it('paused days are neutral', () => {
    const entries = ['2026-09-01', '2026-09-05'].map(done)
    const s = computeHabitStreak(
      ctx({ type: 'daily' }, { pause: { from: '2026-09-02', to: '2026-09-04' } }),
      entries,
      '2026-09-05',
    )
    expect(s.current).toBe(2)
  })
  it('a skip keeps the streak and adds nothing', () => {
    const entries: HabitEntry[] = [
      done('2026-09-01'),
      { localDate: '2026-09-02', state: 'skipped' },
      done('2026-09-03'),
    ]
    expect(computeHabitStreak(ctx({ type: 'daily' }), entries, '2026-09-03').current).toBe(2)
  })
  it('weekly habits count weeks that met the quota', () => {
    // Week of Mon 2026-08-31: quota 2. Done Tue 1, Wed 2. Next week one done only.
    const entries = ['2026-09-01', '2026-09-02', '2026-09-08'].map(done)
    const s = computeHabitStreak(ctx({ type: 'timesPerWeek', times: 2 }), entries, '2026-09-20')
    expect(s.current).toBe(0)
    expect(s.longest).toBe(1)
  })
  it('never exceeds scheduled days since creation, repairs included', () => {
    const entries: HabitEntry[] = [
      { localDate: '2026-09-01', state: 'repaired' },
      done('2026-09-02'),
    ]
    const s = computeHabitStreak(ctx({ type: 'daily' }), entries, '2026-09-02')
    expect(s.current).toBeLessThanOrEqual(s.cap)
    expect(s.cap).toBe(2)
  })
  it('over a 90 day fixture with a gap, current restarts after it', () => {
    const days = dateRange(START, shiftHabitDate(START, 89))
    const entries = days.filter((_, i) => i !== 40).map(done)
    const s = computeHabitStreak(ctx({ type: 'daily' }), entries, days[89]!)
    expect(s.longest).toBe(49)
    expect(s.current).toBe(49)
  })
})

describe('repair and skip (AMB-301 rule 4, AMB-304)', () => {
  const c: HabitContext = { schedule: { type: 'daily' }, createdOn: START }
  it('repair covers up to two trailing missed days once per 30 days', () => {
    const entries = ['2026-09-01', '2026-09-02'].map(done)
    const plan = planRepair(c, entries, '2026-09-05')
    expect(plan.available).toBe(true)
    expect(plan.days).toEqual(['2026-09-03', '2026-09-04'])
    expect(planRepair(c, entries, '2026-09-06').reason).toBe('too-many-missed')
  })
  it('a recent repair blocks another', () => {
    const entries: HabitEntry[] = [
      done('2026-09-01'),
      { localDate: '2026-09-02', state: 'repaired' },
      done('2026-09-03'),
    ]
    expect(planRepair(c, entries, '2026-09-05').reason).toBe('recent-repair')
    expect(planRepair(c, entries, '2026-10-05').reason).not.toBe('recent-repair')
  })
  it('missed days exclude skipped and paused', () => {
    const entries: HabitEntry[] = [{ localDate: '2026-09-01', state: 'skipped' }]
    const ctx2 = { ...c, pause: { from: '2026-09-02', to: '2026-09-02' } }
    expect(missedDates(ctx2, entries, '2026-09-04')).toEqual(['2026-09-03'])
  })
  it('skips are limited to 2 per 30 days', () => {
    const entries: HabitEntry[] = [
      { localDate: '2026-09-02', state: 'skipped' },
      { localDate: '2026-09-10', state: 'skipped' },
    ]
    expect(skipsInWindow(entries, '2026-09-20')).toBe(2)
    expect(canSkip(c, entries, '2026-09-20')).toBe(false)
    expect(canSkip(c, entries, '2026-10-15')).toBe(true)
    expect(canSkip(c, [done('2026-09-20')], '2026-09-20')).toBe(false)
  })
  it('undo is exact inside 24 hours and locked after', () => {
    expect(isEntryLocked(0, 23 * 3_600_000)).toBe(false)
    expect(isEntryLocked(0, 25 * 3_600_000)).toBe(true)
  })
  it('a finished day stays open for 24 hours after it ends', () => {
    const end = Date.parse('2026-09-02T00:00:00Z')
    expect(isDayOpen('2026-09-01', end + 23 * 3_600_000, 0)).toBe(true)
    expect(isDayOpen('2026-09-01', end + 25 * 3_600_000, 0)).toBe(false)
  })
  it('late night counts for the previous day only when on, and says so', () => {
    const t = Date.parse('2026-09-02T01:30:00Z')
    expect(effectiveCheckDate(t, 0, true)).toEqual({ date: '2026-09-01', countedForPrevious: true })
    expect(effectiveCheckDate(t, 0, false)).toEqual({
      date: '2026-09-02',
      countedForPrevious: false,
    })
    expect(effectiveCheckDate(Date.parse('2026-09-02T04:00:00Z'), 0, true).countedForPrevious).toBe(
      false,
    )
  })
})

describe('statistics (AMB-305)', () => {
  const c: HabitContext = { schedule: { type: 'daily' }, createdOn: '2026-08-01' }
  it('young habits show not enough data', () => {
    const young: HabitContext = { schedule: { type: 'daily' }, createdOn: '2026-09-03' }
    const a = habitAdherence(young, [done('2026-09-03')], '2026-09-05', 7)
    expect(a.notEnoughData).toBe(true)
    expect(a.percent).toBeNull()
  })
  it('adherence excludes paused and skipped days and keeps separate counts', () => {
    const entries: HabitEntry[] = [
      ...dateRange('2026-09-01', '2026-09-05').map(done),
      { localDate: '2026-09-06', state: 'skipped' },
    ]
    const ctx = { ...c, pause: { from: '2026-09-07', to: '2026-09-08' } }
    const a = habitAdherence(ctx, entries, '2026-09-10', 10)
    expect(a.pausedDays).toBe(2)
    expect(a.skipped).toBe(1)
    expect(a.completed).toBe(5)
    // Days 1-5 done, 9 missed; 10 pending (not counted). 6 skipped, 7-8 paused.
    expect(a.scheduled).toBe(6)
    expect(a.percent).toBe(83)
  })
  it('trend states noise under 5 points', () => {
    const entries = dateRange('2026-08-01', '2026-09-30').map(done)
    const t = habitTrend(c, entries, '2026-09-30', 30)
    expect(t.withinNoise).toBe(true)
    expect(t.direction).toBe('flat')
    const worse = dateRange('2026-08-01', '2026-09-30')
      .filter((_, i) => i < 31 || i % 2 === 0)
      .map(done)
    expect(habitTrend(c, worse, '2026-09-30', 30).direction).toBe('down')
  })
  it('longest streak comes from entries', () => {
    const entries = dateRange('2026-08-01', '2026-08-10').map(done)
    expect(habitStats(c, entries, '2026-08-20').longestStreak).toBe(10)
  })
  it('CSV has one row per entry and quotes cells', () => {
    const csv = habitEntriesToCsv([
      { habit: 'Read, daily', localDate: '2026-09-01', state: 'done', value: 20, source: 'app' },
      { habit: 'Read, daily', localDate: '2026-09-02', state: 'skipped', source: 'app' },
    ])
    const lines = csv.trim().split('\n')
    expect(lines).toHaveLength(3)
    expect(lines[1]).toBe('"Read, daily",2026-09-01,done,20,app')
    expect(lines[2]).toBe('"Read, daily",2026-09-02,skipped,,app')
  })
})

describe('stacking (AMB-303)', () => {
  const a = { id: 'a', name: 'Wake', stackAfter: null }
  const b = { id: 'b', name: 'Stretch', stackAfter: 'a' }
  const cc = { id: 'c', name: 'Read', stackAfter: 'b' }
  it('rejects a cycle naming both habits', () => {
    const msg = validateStackAfter([a, b, cc], 'a', 'c')
    expect(msg).toMatch(/Wake/)
    expect(msg).toMatch(/Read/)
    expect(findStackCycle([a, b, cc])).toBeNull()
  })
  it('anchors are fixed and prayer time only when added', () => {
    expect(validateStackAfter([a], 'a', 'waking')).toBeNull()
    expect(validateStackAfter([a], 'a', 'prayer-time')).toMatch(/not turned on/)
    expect(validateStackAfter([a], 'a', 'prayer-time', ['prayer-time'])).toBeNull()
    expect(validateStackAfter([a], 'a', 'mosque')).toMatch(/not found/)
  })
  it('a stacked habit waits in later until its parent is complete', () => {
    expect(splitToday([a, b, cc], new Set()).later.map((h) => h.id)).toEqual([
      'b',
      'cc'.slice(0, 1) === 'c' ? 'c' : '',
    ])
    const g = splitToday([a, b, cc], new Set(['a']))
    expect(g.now.map((h) => h.id)).toEqual(['a', 'b'])
    expect(g.later.map((h) => h.id)).toEqual(['c'])
  })
  it('deleting a parent re-parents children to no stack', () => {
    const r = reparentOnDelete([a, b, cc], 'a')
    expect(r.reparented).toEqual(['b'])
    expect(r.habits.find((h) => h.id === 'b')?.stackAfter).toBeNull()
  })
})

describe('reminders (AMB-302)', () => {
  const base = {
    cueMinutes: 8 * 60,
    complete: false,
    pausedToday: false,
    quiet: null,
    alreadySentToday: false,
    permission: 'granted' as const,
  }
  it('sends once, at the cue, when nothing blocks', () => {
    expect(decideReminder(base)).toEqual({ send: true })
    expect(decideReminder({ ...base, alreadySentToday: true })).toEqual({
      send: false,
      reason: 'already-sent',
    })
  })
  it('skips complete and paused habits and drops quiet hours instead of delaying', () => {
    expect(decideReminder({ ...base, complete: true })).toMatchObject({ reason: 'complete' })
    expect(decideReminder({ ...base, pausedToday: true })).toMatchObject({ reason: 'paused' })
    const quiet = { fromMinutes: 22 * 60, toMinutes: 9 * 60 }
    expect(inQuietHours(8 * 60, quiet)).toBe(true)
    expect(inQuietHours(12 * 60, quiet)).toBe(false)
    expect(decideReminder({ ...base, quiet })).toMatchObject({ reason: 'quiet-hours' })
  })
  it('denied permission blocks and is re-asked only after 30 days', () => {
    expect(decideReminder({ ...base, permission: 'denied' })).toMatchObject({
      reason: 'permission-denied',
    })
    expect(mayAskPermissionAgain(0, 29 * 86_400_000)).toBe(false)
    expect(mayAskPermissionAgain(0, 31 * 86_400_000)).toBe(true)
  })
  it('reminder text is the short habit name', () => {
    expect(reminderText('  Read   20 pages ')).toBe('Read 20 pages')
    expect(reminderText('x'.repeat(200)).length).toBe(80)
  })
})

describe('due reminder planner (AMB-302)', () => {
  const ctx: HabitContext = { schedule: { type: 'daily' }, createdOn: START }
  const base = {
    today: '2026-09-10',
    quiet: null,
    sentToday: new Set<string>(),
    permission: 'granted' as const,
  }
  const cand = (id: string, cue: number | null, entries: HabitEntry[] = []) => ({
    id,
    name: `Habit ${id}`,
    ctx,
    entries,
    cueMinutes: cue,
  })
  it('lists a habit inside its window and drops the rest with a reason', () => {
    const plan = planDueReminders({
      ...base,
      nowMinutes: 8 * 60 + 10,
      candidates: [
        cand('a', 8 * 60),
        cand('b', 9 * 60),
        cand('c', 7 * 60),
        cand('d', null),
        cand('e', 8 * 60, [{ localDate: '2026-09-10', state: 'skipped' }]),
      ],
    })
    expect(plan.due).toEqual([{ id: 'a', text: 'Habit a' }])
    expect(plan.dropped).toEqual([
      { id: 'b', reason: 'too-early' },
      { id: 'c', reason: 'window-passed' },
      { id: 'd', reason: 'no-cue' },
      { id: 'e', reason: 'complete' },
    ])
  })
  it('respects quiet hours, sent state and permission', () => {
    const run = (over: object) =>
      planDueReminders({ ...base, nowMinutes: 8 * 60, candidates: [cand('a', 8 * 60)], ...over })
    expect(run({ quiet: { fromMinutes: 22 * 60, toMinutes: 9 * 60 } }).dropped[0]?.reason).toBe(
      'quiet-hours',
    )
    expect(run({ sentToday: new Set(['a']) }).dropped[0]?.reason).toBe('already-sent')
    expect(run({ permission: 'denied' }).dropped[0]?.reason).toBe('permission-denied')
  })
  it('skips a habit that is not scheduled today', () => {
    const tueThu: HabitContext = { schedule: { type: 'weekdays', days: [2, 4] }, createdOn: START }
    const plan = planDueReminders({
      ...base,
      today: '2026-09-09', // Wednesday
      nowMinutes: 8 * 60,
      candidates: [{ ...cand('a', 8 * 60), ctx: tueThu }],
    })
    expect(plan.dropped[0]?.reason).toBe('not-scheduled')
  })
})
