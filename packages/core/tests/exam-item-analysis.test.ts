/**
 * The teacher's per-question results (ARE-248, ARE-249): counts always shown, percentages
 * suppressed under the sample floor, drills left out, a late answer counted as skipped.
 */
import { describe, expect, it } from 'vitest'
import {
  buildItemAnalysis,
  CLASS_SAMPLE_MIN,
  type ExamPaper,
  type ExamProfileConfig,
  type ItemAnalysisSitting,
} from '../src/exam-profiles'

const config = (over: Partial<ExamProfileConfig> = {}): ExamProfileConfig => ({
  timing: { totalMinutes: 60, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [{ nameEn: 'Pass', nameAr: 'ناجح', from: 0.5, to: 1 }],
  },
  sections: [
    {
      id: 'a',
      nameEn: 'Grammar',
      nameAr: 'القواعد',
      count: 1,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
  ],
  ...over,
})

const paper: ExamPaper = {
  seed: 1,
  order: ['a'],
  sections: [
    {
      id: 'a',
      questions: [
        {
          cardId: 1,
          sectionId: 'a',
          type: 'mcq',
          prompt: 'Q1',
          options: ['x', 'y', 'z'],
          answerIndex: 0,
        },
      ],
    },
  ],
  report: { sections: [], totalQuestions: 1 } as unknown as ExamPaper['report'],
}

const sitting = (
  id: number,
  given: number | null,
  over: Partial<ItemAnalysisSitting> = {},
): ItemAnalysisSitting => ({
  id,
  status: 'submitted',
  config: config(),
  paper,
  answers:
    given === null ? [] : [{ cardId: 1, value: given, savedAtMs: 5_000, firstSeenAtMs: 1_000 }],
  endsAt: '2099-01-01T00:00:00.000Z',
  ...over,
})

describe('buildItemAnalysis', () => {
  it('suppresses percentages under the floor but keeps the counts', () => {
    const out = buildItemAnalysis([sitting(1, 0), sitting(2, 1)])
    expect(out.suppressed).toBe(true)
    const q = out.questions[0]!
    expect(q).toMatchObject({
      asked: 2,
      answered: 2,
      correct: 1,
      suppressed: true,
      percentCorrect: null,
    })
  })

  it('shows percent correct, skips, time and the option split at the floor', () => {
    const rows = [sitting(1, 0), sitting(2, 0), sitting(3, 1), sitting(4, 1), sitting(5, null)]
    expect(rows.length).toBe(CLASS_SAMPLE_MIN)
    const out = buildItemAnalysis(rows)
    const q = out.questions[0]!
    expect(out.suppressed).toBe(false)
    expect(q.asked).toBe(5)
    expect(q.answered).toBe(4)
    expect(q.skipped).toBe(1)
    expect(q.percentCorrect).toBe(0.5)
    expect(q.averageMs).toBe(4_000)
    expect(q.options!.map((o) => o.picks)).toEqual([2, 2, 0])
    expect(q.options![0]!.isKey).toBe(true)
    expect(q.options![2]!.dead).toBe(true)
    expect(q.options![0]!.dead).toBe(false)
  })

  it('leaves drills and open sittings out and counts the drills', () => {
    const drill = config({ drill: { sectionId: 'a', fromAttemptId: 1 } })
    const out = buildItemAnalysis([
      sitting(1, 0),
      sitting(2, 0, { config: drill }),
      sitting(3, 0, { status: 'running' }),
    ])
    expect(out.sittings).toBe(1)
    expect(out.drillsExcluded).toBe(1)
  })

  it('counts a late answer as skipped, never as a distractor pick', () => {
    const late = sitting(1, 1, {
      endsAt: '1970-01-01T00:00:01.000Z',
    })
    const out = buildItemAnalysis([late])
    const q = out.questions[0]!
    expect(q.answered).toBe(0)
    expect(q.skipped).toBe(1)
    expect(q.options!.every((o) => o.picks === 0)).toBe(true)
  })
})
