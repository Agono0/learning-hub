import { describe, expect, it } from 'vitest'
import {
  initialTimer,
  leaveOutcome,
  normalizeSettings,
  remainingMs,
  stepTimer,
  type TimerEvent,
  type TimerState,
} from '../src/session-timer/breaks'

const MIN = 60_000
function run(s: TimerState, ...events: TimerEvent[]) {
  const all: string[] = []
  for (const e of events) {
    const r = stepTimer(s, e)
    s = r.state
    all.push(...r.signals)
  }
  return { s, all }
}

describe('break rules', () => {
  it('defaults to 25 and 5 minutes', () => {
    const s = initialTimer()
    expect(s.settings.workMinutes).toBe(25)
    expect(s.settings.breakMinutes).toBe(5)
    expect(remainingMs(s)).toBe(25 * MIN)
  })

  it('clamps settings and keeps the long break at least as long as the short one', () => {
    const n = normalizeSettings({
      workMinutes: 999,
      breakMinutes: 20,
      longBreakMinutes: 3,
      longBreakEvery: 1,
    })
    expect(n.workMinutes).toBe(180)
    expect(n.longBreakMinutes).toBe(20)
    expect(n.longBreakEvery).toBe(2)
  })

  it('moves to a break when the interval ends and counts it', () => {
    const { s, all } = run(initialTimer(), { type: 'tick', ms: 25 * MIN })
    expect(s.phase).toBe('break')
    expect(s.intervalCount).toBe(1)
    expect(all).toEqual(['interval-completed', 'break-started'])
  })

  it('waits for the card to be graded before breaking', () => {
    const a = run(initialTimer(), { type: 'card-opened' }, { type: 'tick', ms: 25 * MIN })
    expect(a.s.phase).toBe('work')
    expect(a.s.breakDue).toBe(true)
    expect(a.all).toEqual(['interval-completed'])
    const b = run(a.s, { type: 'tick', ms: 5 * MIN })
    expect(b.s.workMs).toBe(25 * MIN)
    const c = run(b.s, { type: 'card-graded' })
    expect(c.s.phase).toBe('break')
    expect(c.all).toEqual(['break-started'])
  })

  it('uses a long break after every fourth interval', () => {
    let s = initialTimer()
    for (let i = 0; i < 4; i++) {
      s = run(s, { type: 'tick', ms: 25 * MIN }).s
      if (i < 3) {
        expect(s.longBreak).toBe(false)
        s = run(s, { type: 'tick', ms: 5 * MIN }).s
      }
    }
    expect(s.longBreak).toBe(true)
    expect(remainingMs(s)).toBe(15 * MIN)
  })

  it('records a skipped break and starts the next work interval', () => {
    const { s, all } = run(initialTimer(), { type: 'tick', ms: 25 * MIN }, { type: 'skip-break' })
    expect(s.phase).toBe('work')
    expect(s.skippedBreaks).toBe(1)
    expect(all).toContain('break-skipped')
  })

  it('ignores skip during work', () => {
    expect(run(initialTimer(), { type: 'skip-break' }).s.skippedBreaks).toBe(0)
  })

  it('never adds break time to work time', () => {
    const { s } = run(initialTimer(), { type: 'tick', ms: 25 * MIN }, { type: 'tick', ms: 5 * MIN })
    expect(s.phase).toBe('work')
    expect(s.workMs).toBe(25 * MIN)
  })

  it('keeps the count when leaving in a break and asks when leaving in work', () => {
    const inBreak = run(initialTimer(), { type: 'tick', ms: 25 * MIN }).s
    expect(leaveOutcome(inBreak)).toEqual({ keepCount: 1, openWorkMs: 0, askKeepOrDiscard: false })
    const inWork = run(initialTimer(), { type: 'tick', ms: 3 * MIN }).s
    expect(leaveOutcome(inWork)).toEqual({
      keepCount: 0,
      openWorkMs: 3 * MIN,
      askKeepOrDiscard: true,
    })
  })

  it('freezes while backgrounded and names the paused phase', () => {
    const a = run(
      initialTimer(),
      { type: 'tick', ms: MIN },
      { type: 'background' },
      { type: 'tick', ms: 10 * MIN },
    )
    expect(a.s.pausedPhase).toBe('work')
    expect(a.s.workMs).toBe(MIN)
    expect(run(a.s, { type: 'foreground' }).s.pausedPhase).toBeNull()
  })
})

describe('break suppression for short blocks', () => {
  it('drops the break when it is longer than a fifth of the work', async () => {
    const { breaksSuppressedFor } = await import('../src/session-timer/breaks')
    expect(breaksSuppressedFor(10, 5)).toBe(true)
    expect(breaksSuppressedFor(25, 5)).toBe(false)
  })
})
