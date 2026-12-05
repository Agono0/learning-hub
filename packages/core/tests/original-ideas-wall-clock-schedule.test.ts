import { describe, expect, it } from 'vitest'
import {
  dstAffectedDays,
  relocateScheduleBlock,
  resolveOccurrence,
  resolveOccurrences,
  tzChangeLogEntry,
  type ScheduleBlock,
} from '../src/original-ideas/wall-clock-schedule'

// AC-06 fixture: Africa/Cairo reintroduced DST; in 2026 the clock springs
// forward on Apr 24 at 00:00 and falls back on Oct 30 at 00:00.
const TZ = 'Africa/Cairo'
const GAP_DAY = '2026-04-24'
const NORMAL_DAY = '2026-04-25'
const AMBIGUOUS_DAY = '2026-10-29' // 23:xx repeats when the clock falls back at midnight

describe('OI-C5 wall-clock schedules (AC-06)', () => {
  it('a nonexistent wall time is flagged and moved to the next valid time', () => {
    const occurrence = resolveOccurrence(TZ, GAP_DAY, '00:30')
    expect(occurrence.flags.nonexistent).toBe(true)
    expect(occurrence.requestedWallTime).toBe('00:30')
    expect(occurrence.wallTime).toBe('01:00')
    expect(occurrence.tzid).toBe(TZ)
  })

  it('a normal wall time is unflagged and unchanged', () => {
    const occurrence = resolveOccurrence(TZ, NORMAL_DAY, '21:00')
    expect(occurrence.flags).toEqual({ nonexistent: false, ambiguous: false })
    expect(occurrence.wallTime).toBe('21:00')
    expect(occurrence.tzid).toBe(TZ)
  })

  it('an ambiguous wall time uses the first occurrence and is flagged', () => {
    const occurrence = resolveOccurrence(TZ, AMBIGUOUS_DAY, '23:30')
    expect(occurrence.flags.ambiguous).toBe(true)
    expect(occurrence.wallTime).toBe('23:30')
    // The first occurrence is the one before the fallback: UTC+3 in Cairo DST.
    expect(occurrence.instant.toISOString()).toBe('2026-10-29T20:30:00.000Z')
  })

  it('a week listing flags exactly the transition days', () => {
    const block: ScheduleBlock = { id: 'b1', localTime: '00:30', tzid: TZ, keepMode: 'wall' }
    const week = resolveOccurrences(block, '2026-04-22', '2026-04-26')
    expect(week).toHaveLength(5)
    const flagged = week.filter((o) => o.flags.nonexistent || o.flags.ambiguous)
    expect(flagged.map((o) => o.dateISO)).toEqual([GAP_DAY])
    expect(dstAffectedDays(block, '2026-04-22', '2026-04-26')).toHaveLength(1)
  })

  it('travel keeps wall times or instants per the one recorded choice', () => {
    const habit: ScheduleBlock = { id: 'h', localTime: '21:00', tzid: TZ, keepMode: 'wall' }
    expect(relocateScheduleBlock(habit, 'Europe/London', 'wall', NORMAL_DAY).localTime).toBe(
      '21:00',
    )
    const cls: ScheduleBlock = { id: 'c', localTime: '21:00', tzid: TZ, keepMode: 'instant' }
    const moved = relocateScheduleBlock(cls, 'Europe/London', 'instant', NORMAL_DAY)
    // 21:00 in Cairo (UTC+3 in DST) is 19:00 in London (UTC+1 in BST).
    expect(moved.localTime).toBe('19:00')
    expect(moved.tzid).toBe('Europe/London')
    const log = tzChangeLogEntry(TZ, 'Europe/London', 'wall', '2026-12-05T20:00:00.000Z')
    expect(log.decidedMode).toBe('wall')
  })
})
