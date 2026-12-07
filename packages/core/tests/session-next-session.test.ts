/**
 * `planNextSession` — what `/schedule` shows as the next sitting.
 *
 * The rule under test is that the schedule never invents a limit: with a fatigue knee the queue is
 * cut at it and the sitting gets a length, and with no evidence the queue comes back whole and the
 * headline says why. The audit itself is covered by the session-fatigue suite; these tests feed it
 * fixed audits so the cutting and the wording are what is measured.
 */
import { describe, expect, it } from 'vitest'
import type { FatAudit } from '../src/session-fatigue/audit'
import { planNextSession, summarizeFatigue } from '../src/session-fatigue/report'

function audit(over: Partial<FatAudit> = {}): FatAudit {
  return {
    asOf: '2026-12-03T00:00:00.000Z',
    windowDays: 60,
    reviews: 0,
    sessions: 0,
    usableSessions: 0,
    truncated: false,
    skipped: 0,
    medianSessionReviews: 0,
    medianSecondsPerReview: 0,
    curve: [],
    knee: {
      at: null,
      drop: null,
      dropLow: null,
      dropHigh: null,
      before: 0,
      after: 0,
      verdict: 'insufficient',
    },
    warmup: { first: null, next: null, slowStart: false },
    advice: {
      maxReviews: null,
      minutes: null,
      breakMinutes: 5,
      why: 'Not enough sessions yet.',
      whyKey: 'sched.fatigue.why.insufficient',
    },
    recent: [],
    ...over,
  }
}

const fatigue = (at: number, minutes: number): FatAudit =>
  audit({
    usableSessions: 9,
    knee: {
      at,
      drop: 0.12,
      dropLow: 0.04,
      dropHigh: 0.2,
      before: 120,
      after: 90,
      verdict: 'fatigue',
    },
    advice: {
      maxReviews: at,
      minutes,
      breakMinutes: 5,
      why: `Stop near ${at}.`,
      whyKey: 'sched.fatigue.why.fatigue',
      whyParams: { at },
    },
  })

const queue = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

describe('planNextSession', () => {
  it('cuts the queue at the knee and says how long the sitting is', () => {
    const next = planNextSession(queue(75), fatigue(30, 12))
    expect(next.cards).toHaveLength(30)
    expect(next.cards[0]).toBe(1)
    expect(next.perSession).toBe(30)
    expect(next.minutes).toBe(12)
    expect(next.breakMinutes).toBe(5)
    expect(next.kneeAt).toBe(30)
    expect(next.furtherSessions).toBe(2)
    expect(next.headline).toContain('30 cards')
    expect(next.headline).toContain('12 minutes')
  })

  it('leaves a short queue whole rather than padding it to the knee', () => {
    const next = planNextSession(queue(12), fatigue(30, 12))
    expect(next.cards).toHaveLength(12)
    expect(next.furtherSessions).toBe(0)
  })

  it('keeps the whole queue when the audit has no evidence, and says so', () => {
    const next = planNextSession(queue(40), audit())
    expect(next.cards).toHaveLength(40)
    expect(next.perSession).toBeNull()
    expect(next.kneeAt).toBeNull()
    expect(next.furtherSessions).toBe(0)
    expect(next.headline).toContain('40 cards due')
  })

  it('does not offer a sitting when nothing is due', () => {
    const next = planNextSession([], fatigue(30, 12))
    expect(next.cards).toEqual([])
    expect(next.headline).toContain('Nothing is due')
  })

  it('drops duplicate ids so one card is not counted twice', () => {
    const next = planNextSession([4, 4, 9, 4], fatigue(30, 12))
    expect(next.cards).toEqual([4, 9])
  })

  it('names every sentence with a key so a surface can paint it in its own language', () => {
    const next = planNextSession(queue(75), fatigue(30, 12))
    expect(next.whyKey).toBe('sched.fatigue.why.fatigue')
    expect(next.whyParams).toEqual({ at: 30 })

    const report = summarizeFatigue(fatigue(30, 12))
    expect(report.headlineLine.key).toBe('sched.fatigue.headline.fatigue')
    expect(report.headlineLine.params).toEqual({ drop: 12, at: 30 })
    expect(report.adviceLines.map((line) => line.key)).toEqual([
      'sched.fatigue.why.fatigue',
      'sched.fatigue.advice.minutes',
    ])
    expect(report.caveatLines).toHaveLength(3)
    // The words stay beside the key: a host with no catalog prints them, and they are what the
    // paragraph said before this change.
    expect(report.headlineLine.text).toBe(report.headline)
    expect(report.caveatLines.map((line) => line.text)).toEqual(report.caveats)
  })

  it('reports the knee only when the verdict is fatigue', () => {
    const steady = audit({
      usableSessions: 9,
      knee: {
        at: 25,
        drop: 0.01,
        dropLow: -0.02,
        dropHigh: 0.04,
        before: 90,
        after: 90,
        verdict: 'steady',
      },
      advice: {
        maxReviews: null,
        minutes: null,
        breakMinutes: 5,
        why: 'No sign of a drop.',
        whyKey: 'sched.fatigue.why.steady',
      },
    })
    expect(planNextSession(queue(10), steady).kneeAt).toBeNull()
  })
})
