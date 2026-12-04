/**
 * Grading is not affected by the review screen's answer folding (ARE-041).
 *
 * The review panel folds accepted spellings that differ only by surrounding
 * space, trailing punctuation or case so it can print one row: `sameAnswerKey`
 * and `distinctAccepted` in
 * apps/web/src/components/exam-profiles/ExamReviewPanel.tsx. Both are local to
 * that component and are not imported by anything that grades. The verdict still
 * comes from gradePaper -> isCorrect -> gradeTypedAnswer, which folds nothing but
 * whitespace, tatweel and (under the policy) diacritics. These tests pin what
 * that path answers for the three variants the fold merges, so a later change to
 * the display cannot move a mark without failing here.
 */
import { describe, expect, it } from 'vitest'
import {
  buildPaper,
  gradePaper,
  type ExamAnswerRecord,
  type ExamPoolCard,
  type ExamProfileConfig,
} from '../src/exam-profiles'

const config: ExamProfileConfig = {
  timing: { totalMinutes: 10, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [
      { nameEn: 'Below', nameAr: 'أقل', from: 0, to: 0.5 },
      { nameEn: 'Pass', nameAr: 'ناجح', from: 0.5, to: 1 },
    ],
  },
  sections: [
    {
      id: 'written',
      nameEn: 'Written',
      nameAr: 'مكتوب',
      count: 1,
      minutes: null,
      mix: [{ type: 'typein', weight: 1 }],
      lockOnLeave: false,
    },
  ],
}

const endsAtMs = 1_000_000

/** The verdict gradePaper gives one typed answer against one accepted list. */
function verdict(accepted: string[], given: string): boolean {
  const pool: ExamPoolCard[] = [{ id: 7, type: 'typein', prompt: 'Q7', accepted }]
  const paper = buildPaper(config, pool, { seed: 1, sourceCount: 1 })
  const answers: ExamAnswerRecord[] = [
    { cardId: paper.sections[0].questions[0].cardId, value: given, savedAtMs: endsAtMs - 1000 },
  ]
  const graded = gradePaper(config, paper, answers, { endsAtMs, deckPolicy: 'ignore-diacritics' })
  return graded.lines[0].correct
}

describe('a folded answer is still graded by the raw comparison', () => {
  it('accepts a punctuation variant when the accepted list holds it too', () => {
    const accepted = ['The letter was written by her.', 'The letter was written by her']
    expect(verdict(accepted, 'The letter was written by her.')).toBe(true)
    expect(verdict(accepted, 'The letter was written by her')).toBe(true)
  })

  it('still marks a punctuation variant wrong when the accepted list does not hold it', () => {
    // The review screen prints this pair as one row labelled both answers. The
    // mark must not follow the label: the grader never stripped the full stop.
    expect(verdict(['The letter was written by her'], 'The letter was written by her.')).toBe(false)
  })

  it('still marks a case variant wrong', () => {
    expect(verdict(['The letter was written by her.'], 'the letter was written by her.')).toBe(
      false,
    )
  })

  it('still marks a one-letter difference wrong', () => {
    expect(verdict(['The letter was written by her.'], 'The letter was wrote by her.')).toBe(false)
    expect(verdict(['يذهب'], 'يذهبوا')).toBe(false)
  })

  it('keeps the exact spelling right, so the wrong marks above are the fold and not the fixture', () => {
    expect(verdict(['The letter was written by her.'], 'The letter was written by her.')).toBe(true)
    expect(verdict(['يذهب'], 'يذهب')).toBe(true)
  })
})
