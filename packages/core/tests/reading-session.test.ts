/**
 * FCL-008 reading session cases, under the names the entry gives.
 *
 * The cases used to drive `src/sessions/timer.ts`, a second copy of the reading session timer. They now drive
 * `src/reading-session.ts`, the module the reader actually runs (18.70 IDG-002/003), so the same numbers are proved
 * against the code that ships. The goal case moved to `goals.test.ts`: the goal model the app runs is
 * `src/reading/goals.ts` (18/23 BMK-005), not a second per-session one.
 */

import { describe, expect, it } from 'vitest'
import {
  focusLockSuppressesIdle,
  noteReaderActivity,
  readingSessionSummary,
  resolveReadingGap,
  startReadingSession,
  tickReadingSession,
} from '../src/reading-session'
import { summarise } from '../src/sessions/summary'
import type { SessionRecord } from '../src/sessions/summary'

// Fake clock starts at 10:00:00; every event below is a second offset from it.
const T0 = new Date(2026, 11, 2, 10, 0, 0)
const at = (seconds: number) => new Date(T0.getTime() + seconds * 1000)

/** Feed the activity signals in order, the way the reader's activity hook does. */
const run = (seconds: number[]) => {
  let session = startReadingSession(at(0))
  const prompts: number[] = []
  for (const seconds_ of seconds.slice(1)) {
    const result = noteReaderActivity(session, at(seconds_))
    session = result.session
    if (result.prompted) prompts.push(seconds_)
  }
  return { session, prompts }
}

describe('reading session timer (FCL-008)', () => {
  it('counts gaps under the idle limit and nothing after the last event', () => {
    expect(run([0, 30, 60]).session.countedMs).toBe(60_000)
  })

  it('counts every short gap in a longer run', () => {
    expect(run([0, 100, 200, 300, 400]).session.countedMs).toBe(400_000)
  })

  it('drops a gap at or over the idle limit and asks instead of counting it', () => {
    const long = run([0, 121])
    expect(long.session.countedMs).toBe(0)
    expect(long.prompts).toEqual([121])
    expect(run([0, 120]).session.countedMs).toBe(0)
  })

  it('pauses while the reader is away and resumes without counting the time away', () => {
    // Activity at 0 and at 50, then the reader comes back at 500: the 50 seconds count, the 450 away are a question.
    const back = run([0, 50, 500])
    expect(back.session.countedMs).toBe(50_000)
    expect(back.session.pending?.idleMs).toBe(450_000)
    // Keep counts the gap, so the session is 500 seconds and nothing was lost.
    expect(resolveReadingGap(back.session, 'assign').countedMs).toBe(500_000)
  })

  it('ends itself when the question is left unanswered for thirty minutes', () => {
    const back = run([0, 50, 500]).session
    expect(tickReadingSession(back, at(500 + 29 * 60)).endedAt).toBeNull()
    const ended = tickReadingSession(back, at(500 + 30 * 60))
    expect(ended.autoEnded).toBe(true)
    expect(ended.endedAt).toBe(back.lastActivityAt)
  })

  it('reports whole counted minutes for the summary line', () => {
    expect(readingSessionSummary(run([0, 30, 60]).session).countedMin).toBe(1)
  })

  it('summarises two sessions of 600 and 300 seconds as 15 minutes and 2 sessions, with no streak text', () => {
    const records: SessionRecord[] = [
      { docId: 'd1', startedAt: at(0).getTime(), activeMs: 600_000, pagesRead: 4, notesMade: 2 },
      { docId: 'd1', startedAt: at(3600).getTime(), activeMs: 300_000, pagesRead: 2, notesMade: 0 },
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
})

describe('the Max Focus lock read (fail closed)', () => {
  const max = { active: true, mode: 'max' }
  const off = { active: false, mode: 'off' }

  it('suppresses the idle question while the lock read has not answered', () => {
    expect(focusLockSuppressesIdle(undefined, 'pending')).toBe(true)
    expect(focusLockSuppressesIdle(undefined, 'error')).toBe(true)
    expect(focusLockSuppressesIdle(null, 'error')).toBe(true)
  })

  it('still reads a lock that answered', () => {
    expect(focusLockSuppressesIdle(max, 'success')).toBe(true)
    expect(focusLockSuppressesIdle(off, 'success')).toBe(false)
    expect(focusLockSuppressesIdle(null, 'success')).toBe(false)
  })

  it('does not interrupt a protected session on a lock read that failed', () => {
    // The page passes this value into every activity tick; a long gap must not raise the
    // question, and must not be counted as focus either.
    const suppressed = focusLockSuppressesIdle(undefined, 'error')
    const session = startReadingSession(at(0))
    const result = noteReaderActivity(session, at(60 * 12), { maxFocusActive: suppressed })
    expect(result.prompted).toBeNull()
    expect(result.session.countedMs).toBe(0)

    // What the page computed before this fix: `data?.lock?.active === true` on a read that never
    // answered is false, so the same gap raised the question.
    const before = noteReaderActivity(startReadingSession(at(0)), at(60 * 12), {
      maxFocusActive: false,
    })
    expect(before.prompted).not.toBeNull()
  })
})
