import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { examResultEffects, isNotGraded, passedScore } from '../src/lib/exam-result'

describe('a simulator sitting with no questions is not graded', () => {
  it('produces no haptic and no notification at all', () => {
    const effects = examResultEffects({ score: 0, totalQuestions: 0 })
    // The absence is the assertion: not "a different haptic", not "a different
    // notification". A not-graded sitting is silent.
    expect(effects.haptic).toBeNull()
    expect(effects.notification).toBe(false)
    expect(isNotGraded({ score: 0, totalQuestions: 0 })).toBe(true)
  })

  it('never passes an empty sitting, whatever the score says', () => {
    expect(passedScore({ score: 100, totalQuestions: 0 })).toBe(false)
    expect(passedScore({ score: 0, totalQuestions: 0 })).toBe(false)
  })

  it('keeps the graded path unchanged, as the control', () => {
    expect(examResultEffects({ score: 100, totalQuestions: 3 })).toEqual({
      haptic: 'light',
      notification: true,
    })
    expect(examResultEffects({ score: 0, totalQuestions: 3 })).toEqual({
      haptic: 'heavy',
      notification: true,
    })
    expect(isNotGraded({ score: 0, totalQuestions: 3 })).toBe(false)
    expect(passedScore({ score: 70, totalQuestions: 3 })).toBe(true)
    expect(passedScore({ score: 69, totalQuestions: 3 })).toBe(false)
  })
})

describe('the exam-sim page routes every score consumer through the helper', () => {
  const src = readFileSync(new URL('../app/exam-sim/page.tsx', import.meta.url), 'utf8')

  it('reads the effects from examResultEffects instead of scoring inline', () => {
    expect(src).toContain('examResultEffects(report)')
    expect(src).not.toContain('if (report.score >= 50) hapticLight()')
  })

  it('takes the pass check from passedScore, not from a raw comparison', () => {
    expect(src).toContain('passedScore(gradedReport)')
    expect(src).not.toContain('gradedReport.score >= 70')
  })

  it('gates the score render on the not-graded state', () => {
    expect(src).toContain('isNotGraded(gradedReport)')
  })
})
