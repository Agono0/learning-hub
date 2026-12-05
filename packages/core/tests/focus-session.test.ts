/**
 * Tests for the focus session lifecycle machine (AMB-2700, 2701, 2500,
 * 2505, 2705, 2706, 1600): draft validation, countdown semantics, break
 * accounting, auto-break boundaries, end/discard outcomes and presets.
 */

import { describe, expect, it } from 'vitest'
import {
  BREAK_LENGTHS_MIN,
  COUNTDOWN_OPTIONS,
  DEFAULT_BREAK_INTERVAL_MIN,
  DEFAULT_BREAK_LENGTH_MIN,
  FocusSession,
  MAX_PRESETS_PER_MODE,
  type SessionPreset,
  addPreset,
  buildWrapUpSummary,
  defaultSessionDraft,
  repeatDraft,
  validateSessionDraft,
  type SessionDraft,
} from '../src/focus/session'

/** Manual clock. */
function clock(start = 1_000_000) {
  let t = start
  return {
    now: () => t,
    advance(seconds: number) {
      t += seconds * 1000
    },
  }
}

function draft(overrides: Partial<SessionDraft> = {}): SessionDraft {
  return {
    plannedMinutes: 25,
    breakIntervalMin: 0,
    breakLengthMin: null,
    countdownSeconds: 0,
    keepRecords: true,
    ...overrides,
  }
}

const END = { id: 's1', localDate: '2026-11-29' }

describe('draft validation and defaults', () => {
  it('ships honest defaults: breaks 45/5 on, countdown off (AMB-2505, 2701)', () => {
    const d = defaultSessionDraft()
    expect(d.breakIntervalMin).toBe(DEFAULT_BREAK_INTERVAL_MIN)
    expect(d.breakLengthMin).toBe(DEFAULT_BREAK_LENGTH_MIN)
    expect(d.countdownSeconds).toBe(0)
    expect(validateSessionDraft(d)).toEqual([])
  })

  it('refuses out-of-set values', () => {
    expect(validateSessionDraft(draft({ plannedMinutes: 0 }))).not.toEqual([])
    expect(validateSessionDraft(draft({ breakIntervalMin: 17 }))).not.toEqual([])
    expect(validateSessionDraft(draft({ breakLengthMin: 7 }))).not.toEqual([])
    expect(validateSessionDraft(draft({ countdownSeconds: 4 }))).not.toEqual([])
    expect(BREAK_LENGTHS_MIN).toEqual([3, 5, 10])
    expect(COUNTDOWN_OPTIONS).toEqual([0, 3, 5, 10])
  })
})

describe('countdown (AMB-2701)', () => {
  it('counts down, is not session time, and starts on finish', () => {
    const c = clock()
    const s = new FocusSession(draft({ countdownSeconds: 5 }), c.now)
    s.start()
    expect(s.phase).toBe('countdown')
    expect(s.countdownRemainingSeconds).toBe(5)
    c.advance(3)
    expect(s.countdownRemainingSeconds).toBe(2)
    expect(s.focusedSeconds()).toBe(0)
    expect(s.tick()).toEqual([])
    c.advance(2)
    expect(s.tick()).toEqual(['countdown-finished'])
    expect(s.phase).toBe('running')
    c.advance(10)
    expect(s.focusedSeconds()).toBe(10)
  })

  it('any input starts immediately (rule 2)', () => {
    const c = clock()
    const s = new FocusSession(draft({ countdownSeconds: 10 }), c.now)
    s.start()
    s.skipCountdown()
    expect(s.phase).toBe('running')
  })

  it('leaving the screen cancels with no session created (rule 6)', () => {
    const c = clock()
    const s = new FocusSession(draft({ countdownSeconds: 10 }), c.now)
    s.start()
    s.cancelCountdown()
    expect(s.phase).toBe('draft')
    const outcome = s.end(END)
    expect(outcome.record).toBeNull()
    expect(outcome.discarded).toBe(true)
  })
})

describe('running and breaks (AMB-2500)', () => {
  it('auto-breaks at the interval and pauses the timer', () => {
    const c = clock()
    const s = new FocusSession(draft({ breakIntervalMin: 20, breakLengthMin: 5 }), c.now)
    s.start()
    c.advance(20 * 60)
    expect(s.tick()).toEqual(['break-started'])
    expect(s.phase).toBe('break')
    const focusedAtBreak = s.focusedSeconds()
    c.advance(120)
    expect(s.focusedSeconds()).toBe(focusedAtBreak)
    expect(s.breakSeconds).toBe(120)
  })

  it('flags a fixed-length break that ran out but stays in break (rule 4)', () => {
    const c = clock()
    const s = new FocusSession(draft({ breakIntervalMin: 20, breakLengthMin: 5 }), c.now)
    s.start()
    c.advance(20 * 60)
    s.tick()
    c.advance(5 * 60)
    expect(s.tick()).toEqual(['break-length-reached'])
    expect(s.phase).toBe('break')
    expect(s.tick()).toEqual([]) // announced once
    s.resumeFromBreak()
    expect(s.phase).toBe('running')
  })

  it('skips an auto break due inside the last two minutes (AMB-2504 rule 2)', () => {
    const c = clock()
    const s = new FocusSession(draft({ plannedMinutes: 21, breakIntervalMin: 20 }), c.now)
    s.start()
    c.advance(20 * 60)
    // One minute of planned length is left, so no break starts and none is announced.
    expect(s.tick()).toEqual([])
    expect(s.phase).toBe('running')
  })

  it('open-ended breaks never flag', () => {
    const c = clock()
    const s = new FocusSession(draft({ breakIntervalMin: 20, breakLengthMin: null }), c.now)
    s.start()
    c.advance(20 * 60)
    s.tick()
    c.advance(60 * 60)
    expect(s.tick()).toEqual([])
    expect(s.breakLengthReached).toBe(false)
  })

  it('schedules the next boundary from resume time and records break seconds separately', () => {
    const c = clock()
    const s = new FocusSession(
      draft({ plannedMinutes: 90, breakIntervalMin: 20, breakLengthMin: 5 }),
      c.now,
    )
    s.start()
    c.advance(20 * 60)
    s.tick()
    c.advance(5 * 60)
    s.resumeFromBreak()
    c.advance(19 * 60)
    expect(s.tick()).toEqual([])
    c.advance(60)
    expect(s.tick()).toEqual(['break-started'])
    s.resumeFromBreak()
    c.advance(30)
    const outcome = s.end(END)
    expect(outcome.breaks).toBe(2)
    expect(outcome.breakSeconds).toBe(5 * 60)
    expect(outcome.record?.focusedSeconds).toBe(20 * 60 + 20 * 60 + 30)
    expect(outcome.record?.breaks).toBe(2)
  })
})

describe('ending and discarding (AMB-1600, 2706)', () => {
  it('announces the planned length once', () => {
    const c = clock()
    const s = new FocusSession(draft({ plannedMinutes: 1 }), c.now)
    s.start()
    c.advance(60)
    expect(s.tick()).toEqual(['planned-length-reached'])
    expect(s.tick()).toEqual([])
  })

  it('ends into a record and a full wrap-up', () => {
    const c = clock()
    const s = new FocusSession(draft({ taskLabel: 'Read chapter 4', sceneName: 'Rain' }), c.now)
    s.start()
    c.advance(25 * 60)
    const outcome = s.end(END)
    expect(outcome.record?.focusedSeconds).toBe(25 * 60)
    expect(outcome.record?.taskLabel).toBe('Read chapter 4')
    expect(outcome.shortWrapUp).toBe(false)
    const wrap = buildWrapUpSummary(outcome, s.draft, 600)
    expect(wrap.todayTotalSeconds).toBe(600 + 25 * 60)
    expect(wrap.sceneName).toBe('Rain')
  })

  it('short sessions get the short wrap-up (AMB-1600 rule 5)', () => {
    const c = clock()
    const s = new FocusSession(draft(), c.now)
    s.start()
    c.advance(90)
    const outcome = s.end(END)
    expect(outcome.shortWrapUp).toBe(true)
    expect(outcome.record).not.toBeNull() // 90s > 60s minimum
  })

  it('sub-minute sessions are discarded (AMB-900 rule 3)', () => {
    const c = clock()
    const s = new FocusSession(draft(), c.now)
    s.start()
    c.advance(45)
    const outcome = s.end(END)
    expect(outcome.record).toBeNull()
    expect(outcome.discarded).toBe(true)
  })

  it('keepRecords off never writes a record (AMB-2700 rule 7)', () => {
    const c = clock()
    const s = new FocusSession(draft({ keepRecords: false }), c.now)
    s.start()
    c.advance(30 * 60)
    const outcome = s.end(END)
    expect(outcome.record).toBeNull()
    expect(outcome.focusedSeconds).toBe(30 * 60)
  })

  it('discard keeps nothing and cannot be ended again (AMB-2706)', () => {
    const c = clock()
    const s = new FocusSession(draft(), c.now)
    s.start()
    c.advance(300)
    s.discard()
    expect(s.phase).toBe('ended')
    expect(() => s.end(END)).toThrow()
  })
})

describe('presets and repeat (AMB-2705)', () => {
  const preset = {
    name: 'Deep work',
    plannedMinutes: 50,
    breakIntervalMin: 45,
    breakLengthMin: 5,
    countdownSeconds: 3,
  }

  it('caps presets at 10 per mode (rule 4)', () => {
    let list: SessionPreset[] = []
    for (let i = 0; i < MAX_PRESETS_PER_MODE; i++) {
      const next = addPreset(list, { ...preset, name: `p${i}` })
      expect(next).not.toBeNull()
      list = next!
    }
    expect(addPreset(list, preset)).toBeNull()
    expect(list).toHaveLength(10)
  })

  it('repeat uses last settings but never copies the subject (rule 3)', () => {
    const last = draft({ plannedMinutes: 50, taskId: 't1', taskLabel: 'Old task' })
    const again = repeatDraft(last)
    expect(again.plannedMinutes).toBe(50)
    expect(again.taskId).toBeUndefined()
    expect(again.taskLabel).toBeUndefined()
    expect(repeatDraft(null)).toEqual(defaultSessionDraft())
  })
})

describe('interruptions and snapshots (AMB-2900, 2901, 2903)', () => {
  it('interrupt stops focus time; recover resumes without counting the gap', () => {
    const c = clock()
    const s = new FocusSession(draft({ breakIntervalMin: 0 }), c.now)
    s.start()
    c.advance(120)
    s.interrupt()
    expect(s.paused).toBe(true)
    c.advance(600)
    expect(s.focusedSeconds()).toBe(120)
    s.recover(600)
    c.advance(60)
    expect(s.focusedSeconds()).toBe(180)
    expect(s.paused).toBe(false)
  })

  it('an interruption during a break counts as away, not break time', () => {
    const c = clock()
    const s = new FocusSession(draft({ breakLengthMin: 5 }), c.now)
    s.start()
    c.advance(10)
    s.startBreak()
    c.advance(60)
    // interrupted for 120 s: break clock is shifted so it never counts
    c.advance(120)
    s.recover(120)
    expect(s.breakSeconds).toBe(60)
  })

  it('snapshot round-trips through JSON, including no-auto-break', () => {
    const c = clock()
    const s = new FocusSession(draft({ breakIntervalMin: 0 }), c.now)
    s.start()
    c.advance(90)
    const snap = JSON.parse(JSON.stringify(s.snapshot()))
    expect(snap.nextBreakAtFocused).toBeNull()
    const r = FocusSession.restore(draft({ breakIntervalMin: 0 }), snap, c.now)
    c.advance(30)
    expect(r.focusedSeconds()).toBe(120)
    expect(r.phase).toBe('running')
  })
})
