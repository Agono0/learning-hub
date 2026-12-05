/**
 * Today's plan on the focus screen (spec 08 file 18, AMB-1800 to AMB-1802).
 *
 * These cases hold the rules the screen asks `core/focus/plan-handoff/*` for. They fail if the
 * screen starts deciding any of them itself: which block is current, which is next, how many fit,
 * what starting one pre-fills, and whether the wrap up carries a note.
 */
import { describe, expect, it } from 'vitest'
import {
  blockInstants,
  blockMinutes,
  focusPlan,
  localDayKey,
  planChangedNote,
  planRefreshIntervalMs,
  planSignature,
  startFromBlock,
  titleAfterRefresh,
  toBlockView,
  type PlanBlockRow,
} from '@/lib/focus-plan'
import { PLAN_REFRESH_MINUTES } from '@learning-hub/core/focus/plan-handoff/ambient-read'
import { MAX_BLOCKS_SHOWN } from '@learning-hub/core/focus/plan-handoff/plan-cap'
import { MIN_PLANNED_MINUTES } from '@learning-hub/core/focus/plan-handoff/plan-start'

const row = (startMinute: number, minutes: number, label = 'Statistics'): PlanBlockRow => ({
  id: startMinute,
  date: '2026-12-04',
  startMinute,
  endMinute: startMinute + minutes,
  minutes,
  label,
})

/** A local clock reading, since a block's minutes are minutes from local midnight. */
const at = (hour: number, minute = 0) => new Date(2026, 11, 4, hour, minute, 0, 0).toISOString()

describe('what the screen may read from a block (AMB-1800 rule 1)', () => {
  it('keeps the five fields and drops the storage', () => {
    const view = toBlockView(row(540, 45))
    expect(Object.keys(view).sort()).toEqual(
      ['endsAt', 'linkedTask', 'startsAt', 'status', 'title'].sort(),
    )
    expect(view.title).toBe('Statistics')
    expect(view.linkedTask).toBeNull()
  })

  it('turns local minutes into instants on the block day', () => {
    const { startsAt, endsAt } = blockInstants(row(540, 45))
    expect(new Date(startsAt).getHours()).toBe(9)
    expect(new Date(startsAt).getMinutes()).toBe(0)
    expect(new Date(endsAt).getHours()).toBe(9)
    expect(new Date(endsAt).getMinutes()).toBe(45)
    expect(blockMinutes(toBlockView(row(540, 45)))).toBe(45)
  })
})

describe('today (AMB-1800 rules 4 and 5, AMB-1806 rule 1)', () => {
  const rows = [row(540, 60), row(660, 60), row(780, 60), row(900, 60), row(1020, 60)]

  it('has no plan area when nothing is planned', () => {
    expect(focusPlan([], at(9))).toEqual({ current: null, next: null, shown: [], remaining: 0 })
  })

  it('names the block running now and never one that ended', () => {
    const plan = focusPlan(rows, at(9, 30))
    expect(plan.current?.title).toBe('Statistics')
    expect(focusPlan(rows, at(10, 0)).current).toBeNull()
  })

  it('shows at most three upcoming blocks and counts the rest', () => {
    const plan = focusPlan(rows, at(9, 30))
    expect(plan.shown).toHaveLength(MAX_BLOCKS_SHOWN)
    expect(plan.remaining).toBe(1)
  })

  it('calls the running block next until it ends, then the one after', () => {
    // `nextBlockArea` keeps a block that has not ended, so while one runs it is both current and
    // next; the list of upcoming blocks starts after it.
    expect(focusPlan(rows, at(9, 30)).next?.startsAt).toBe(blockInstants(row(540, 60)).startsAt)
    expect(focusPlan(rows, at(10, 0)).next?.startsAt).toBe(blockInstants(row(660, 60)).startsAt)
  })

  it('has nothing next once the last block has ended', () => {
    const plan = focusPlan(rows, at(23, 0))
    expect(plan.next).toBeNull()
    expect(plan.shown).toEqual([])
    expect(plan.remaining).toBe(0)
  })
})

describe('starting from a block (AMB-1801 rules 1 and 6)', () => {
  it('pre-fills the block title and length', () => {
    const start = startFromBlock(toBlockView(row(540, 45, 'Linear algebra')))
    expect(start.taskLabel).toBe('Linear algebra')
    expect(start.plannedMinutes).toBe(45)
    expect(start.notes).toEqual([])
  })

  it('raises a block under the floor and says so', () => {
    const start = startFromBlock(toBlockView(row(540, 3)))
    expect(start.plannedMinutes).toBe(MIN_PLANNED_MINUTES)
    expect(start.notes).toHaveLength(1)
  })
})

describe('a plan that changes during a session (AMB-1802)', () => {
  it('re-reads on the slow refresh, never on a push', () => {
    expect(planRefreshIntervalMs()).toBe(PLAN_REFRESH_MINUTES * 60_000)
  })

  it('follows a renamed block without touching the session task', () => {
    const next = titleAfterRefresh({
      shownTitle: 'Statistics',
      sessionTask: 'Statistics',
      remoteTitle: 'Statistics and probability',
    })
    expect(next.shownTitle).toBe('Statistics and probability')
    expect(next.sessionTask).toBe('Statistics')
  })

  it('carries the note only when the plan changed', () => {
    expect(planChangedNote(false)).toBeNull()
    expect(planChangedNote(true)).not.toBeNull()
  })

  it('notices a change through the signature', () => {
    const before = planSignature([row(540, 45)])
    expect(planSignature([row(540, 45)])).toBe(before)
    expect(planSignature([row(540, 45, 'Linear algebra')])).not.toBe(before)
    expect(planSignature([row(540, 60)])).not.toBe(before)
    expect(planSignature([row(540, 45), row(660, 60)])).not.toBe(before)
  })
})

describe('the day key', () => {
  it('is the learner own day, not UTC', () => {
    expect(localDayKey(new Date(2026, 11, 4, 23, 30))).toBe('2026-12-04')
    expect(localDayKey(new Date(2026, 0, 1, 0, 15))).toBe('2026-01-01')
  })
})
