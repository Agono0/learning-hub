/**
 * FCL-008 reading session cases, under the names the entry gives. The entry's `src/sessions/tests.ts` would be a
 * module with no caller, so the cases live here.
 */

import { describe, expect, it } from 'vitest'
import { IDLE_MS, activeMs, emptyTimer, noteActivity, noteLeave } from '../src/sessions/timer'
import { goalProgress } from '../src/sessions/goal'
import { summarise } from '../src/sessions/summary'
import type { SessionRecord } from '../src/sessions/summary'

// Fake clock starts at 10:00:00; every event below is a millisecond offset from it.
const T0 = new Date(2026, 11, 2, 10, 0, 0).getTime()
const at = (seconds: number) => T0 + seconds * 1000

const run = (seconds: number[]) =>
  seconds.reduce((state, s) => noteActivity(state, at(s)), emptyTimer())

describe('reading session timer (FCL-008)', () => {
  it('counts gaps under the idle limit and nothing after the last event', () => {
    expect(activeMs(run([0, 30, 60]))).toBe(60_000)
  })

  it('counts every short gap in a longer run', () => {
    expect(activeMs(run([0, 100, 200, 300, 400]))).toBe(400_000)
  })

  it('drops a gap at or over the idle limit and starts a new run from that event', () => {
    expect(activeMs(run([0, 121]))).toBe(0)
    expect(activeMs(run([0, 120]))).toBe(0)
    expect(activeMs(run([0, 121, 131]))).toBe(10_000)
  })

  it('pauses while the reader is away and resumes without counting the time away', () => {
    // Activity at 0, the reader leaves at 50, comes back at 500: the 50 seconds before leaving count, the 450 away
    // do not, and the return starts a fresh run.
    const left = noteLeave(noteActivity(emptyTimer(), at(0)), at(50))
    expect(activeMs(left)).toBe(50_000)
    const back = noteActivity(left, at(500))
    expect(activeMs(back)).toBe(50_000)
    expect(activeMs(noteActivity(back, at(530)))).toBe(80_000)
  })

  it('counts nothing at all when the timer is off', () => {
    const off = noteActivity(emptyTimer(false), at(0))
    expect(activeMs(off)).toBe(0)
    expect(off.events).toEqual([])
  })

  it('reaches a 20 minute goal once at 1200 active seconds and never un-reaches it', () => {
    const goal = { unit: 'minutes' as const, amount: 20 }
    expect(goalProgress(goal, { minutes: 19, pages: 0 }).reached).toBe(false)
    const reached = goalProgress(goal, { minutes: 20, pages: 0 })
    expect(reached.reached).toBe(true)
    expect(reached.key).toBe('l7b.sessions.goalReached')
    expect(goalProgress(goal, { minutes: 21, pages: 0 }).reached).toBe(true)
  })

  it('summarises two sessions of 600 and 300 seconds as 15 minutes and 2 sessions, with no streak text', () => {
    const records: SessionRecord[] = [
      { docId: 'd1', startedAt: at(0), activeMs: 600_000, pagesRead: 4, notesMade: 2 },
      { docId: 'd1', startedAt: at(3600), activeMs: 300_000, pagesRead: 2, notesMade: 0 },
    ]
    const totals = summarise(records)
    expect(totals.minutes).toBe(15)
    expect(totals.sessions).toBe(2)
    expect(Object.keys(totals).sort()).toEqual([
      'activeMs',
      'minutes',
      'notesMade',
      'pagesRead',
      'sessions',
    ])
  })

  it('uses the shared idle limit, so two minutes means two minutes', () => {
    expect(IDLE_MS).toBe(120_000)
  })
})
