/**
 * Exam simulator timer, expiry cutoff and question map (spec 24/03 ARE-024..026).
 */
import { describe, expect, it } from 'vitest'
import {
  applyExpiryCutoff,
  buildQuestionMap,
  formatExamClock,
  measureSkew,
  timerView,
} from '../src/exam-sim'

const MIN = 60_000
const END = 1_000_000_000_000

describe('timer (ARE-024)', () => {
  it('a device clock 90 seconds ahead still shows the correct remaining time', () => {
    const skew = measureSkew(END - 30 * MIN + 90_000, END - 30 * MIN)
    expect(skew).toBe(90_000)
    const v = timerView({ endsAtMs: END, skewMs: skew }, END - 30 * MIN + 90_000)
    expect(v.remainingMs).toBe(30 * MIN)
    expect(v.label).toBe('30:00')
    expect(v.phase).toBe('running')
  })

  it('warns at 10 minutes and again at 1 minute', () => {
    expect(timerView({ endsAtMs: END, skewMs: 0 }, END - 10 * MIN)).toMatchObject({
      phase: 'warning',
      warningMinutes: 10,
    })
    expect(timerView({ endsAtMs: END, skewMs: 0 }, END - 30_000)).toMatchObject({
      phase: 'warning',
      warningMinutes: 1,
    })
    expect(timerView({ endsAtMs: END, skewMs: 0 }, END - 10 * MIN - 1).phase).toBe('running')
  })

  it('profile adjustable warning thresholds', () => {
    const v = timerView({ endsAtMs: END, skewMs: 0, warnAtMinutes: [5] }, END - 4 * MIN)
    expect(v.warningMinutes).toBe(5)
    expect(timerView({ endsAtMs: END, skewMs: 0, warnAtMinutes: [5] }, END - 6 * MIN).phase).toBe(
      'running',
    )
  })

  it('at zero and after it the phase is expired and the label never goes negative', () => {
    expect(timerView({ endsAtMs: END, skewMs: 0 }, END).phase).toBe('expired')
    const late = timerView({ endsAtMs: END, skewMs: 0 }, END + 5 * MIN)
    expect(late.remainingMs).toBe(0)
    expect(late.label).toBe('0:00')
  })

  it('formats hours and rounds a partial second up', () => {
    expect(formatExamClock(3 * 3600_000 + 5 * MIN + 7_000)).toBe('3:05:07')
    expect(formatExamClock(59_001)).toBe('1:00')
    expect(formatExamClock(-5)).toBe('0:00')
  })

  it('a NaN skew is treated as 0', () => {
    expect(timerView({ endsAtMs: END, skewMs: Number.NaN }, END - MIN).remainingMs).toBe(MIN)
  })
})

describe('expiry cutoff (ARE-026)', () => {
  it('a submit 5 minutes after expiry grades only answers saved before the end instant', () => {
    const answers = [
      { questionId: 1, savedAtMs: END - 2 * MIN },
      { questionId: 2, savedAtMs: END },
      { questionId: 3, savedAtMs: END + 1 },
      { questionId: 4, savedAtMs: END + 5 * MIN },
    ]
    const { graded, excluded } = applyExpiryCutoff(answers, END)
    expect(graded.map((a) => a.questionId)).toEqual([1, 2])
    expect(excluded.map((a) => a.questionId)).toEqual([3, 4])
  })
})

describe('question map (ARE-025)', () => {
  const qs = [
    { id: 1, answered: true, flagged: false },
    { id: 2, answered: false, flagged: false },
    { id: 3, answered: true, flagged: true },
    { id: 4, answered: false, flagged: true },
  ]

  it('four states with an icon each, so color is never the only cue', () => {
    const m = buildQuestionMap(qs, 2)
    expect(m.cells.map((c) => c.state)).toEqual(['answered', 'current', 'flagged', 'flagged'])
    expect(new Set(m.cells.map((c) => c.icon)).size).toBe(3)
    expect(buildQuestionMap(qs, null).cells[1]?.icon).toBe('circle')
  })

  it('counts ignore the current marker and flagged questions keep their answer count', () => {
    expect(buildQuestionMap(qs, 1).counts).toEqual({ answered: 2, unanswered: 2, flagged: 2 })
  })
})
