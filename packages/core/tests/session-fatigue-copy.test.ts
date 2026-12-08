/**
 * The session-fatigue card names its measure instead of saying "accuracy".
 *
 * The card's numbers come from `isCorrectGrade`: a review counts as good only when it was graded
 * Good or Easy, so Hard counts as a miss. Every other accuracy on screen - "% correct today", the
 * best-hours chart, the calibration curve, true retention - counts Hard as a hit (`rating > 1`).
 * The two rules are both right and must stay apart (see `docs/thresholds.md`); what was wrong was
 * one word on one screen, so a learner reading "78% correct today" and "accuracy falls by 4 points"
 * was reading two different measures under the same noun.
 *
 * These tests pin the wording in both places it can reach a reader: the sentence core assembles as
 * a fallback (MCP, CLI and the headless server have no catalog) and the catalog the card paints.
 */
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { FatAudit } from '../src/session-fatigue/audit'
import type { Knee } from '../src/session-fatigue/knee'
import { summarizeFatigue } from '../src/session-fatigue/report'
import { ar } from '../src/i18n/catalogs/lanes/t1-schedule-sitting.ar'
import { en } from '../src/i18n/catalogs/lanes/t1-schedule-sitting'

const ROOT = resolve(__dirname, '../../..')
const SUBSET = 'apps/web/src/ui/lane-catalogs/subsets/src-components--t1-schedule-sitting.ts'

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

const withKnee = (verdict: Knee['verdict']): FatAudit =>
  audit({
    usableSessions: 9,
    knee: {
      at: 30,
      drop: verdict === 'steady' ? 0.02 : 0.12,
      dropLow: 0.04,
      dropHigh: 0.2,
      before: 120,
      after: 90,
      verdict,
    },
  })

describe('the fatigue card names its measure', () => {
  it('says good-or-better rather than accuracy in every verdict core can write', () => {
    for (const verdict of ['fatigue', 'steady', 'inconclusive', 'insufficient'] as const) {
      const report = summarizeFatigue(withKnee(verdict))
      expect(report.headline, verdict).toMatch(/good-or-better rate/i)
      expect(report.headline, verdict).not.toMatch(/accuracy/i)
      expect(report.headlineLine.text, verdict).toBe(report.headline)
    }
  })

  it('keeps the word out of the caveats and the advice', () => {
    const report = summarizeFatigue(withKnee('fatigue'))
    for (const text of [...report.caveats, ...report.advice]) {
      expect(text).not.toMatch(/accuracy/i)
    }
  })
})

describe('the catalog the card paints says the same thing', () => {
  const measureKeys = [
    'sched.fatigue.caveat.corrected',
    'sched.fatigue.headline.fatigue',
    'sched.fatigue.headline.steady',
    'sched.fatigue.headline.chance',
    'sched.fatigue.why.fatigue',
    'sched.fatigue.why.steady',
  ] as const

  it('has no sched.fatigue string that says accuracy, in either locale', () => {
    const offenders = Object.entries(en)
      .filter(([key]) => key.startsWith('sched.fatigue.'))
      .filter(([, value]) => /accuracy/i.test(value))
      .map(([key]) => key)
    expect(offenders).toEqual([])

    const arabic = Object.entries(ar)
      .filter(([key]) => key.startsWith('sched.fatigue.'))
      .filter(([, value]) => value.includes('الدقة'))
      .map(([key]) => key)
    expect(arabic).toEqual([])
  })

  it('names the measure in each of the six strings', () => {
    for (const key of measureKeys) {
      expect(en[key], key).toMatch(/good-or-better rate/i)
    }
  })

  it("names the two grades that count in Arabic, in the app's own words for them", () => {
    // Six Arabic surfaces label grade 3 "جيد" and grade 4 "سهل"; the review buttons in
    // l7-review-flow say "كويس" in the colloquial. The schedule lane is written in MSA, so it
    // takes the majority label, and "مراجعة" rather than "إجابة" because a review is what is rated.
    for (const key of measureKeys) {
      expect(ar[key], key).toContain('جيد')
      expect(ar[key], key).toContain('سهل')
      expect(ar[key], key).toContain('المراجعات')
      expect(ar[key], key).not.toContain('الإجابات')
    }
  })

  it('leaves no accuracy in the generated surface subset', () => {
    const subset = readFileSync(join(ROOT, SUBSET), 'utf8')
    expect(subset).not.toMatch(/accuracy/i)
  })
})
