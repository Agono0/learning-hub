import { describe, expect, it } from 'vitest'
import {
  EXAM_ACCESSIBILITY_SELF_TEST,
  EXAM_AIDS,
  examResultsView,
  resolveExamAids,
  selfTestSummary,
} from '../src/exam-sim/accessibility'

describe('exam aids (ARE-122)', () => {
  it('turns on a learner preference the profile allows', () => {
    const resolved = resolveExamAids({
      profileAllowed: ['extra_time', 'reading_support'],
      userPrefs: ['extra_time'],
    })
    expect(resolved.active).toEqual(['extra_time'])
    expect(resolved.available).toEqual(['reading_support'])
  })

  it('keeps a locked aid on whatever the learner prefers', () => {
    const resolved = resolveExamAids({
      profileAllowed: ['extra_time'],
      profileLocked: ['extra_time'],
      userPrefs: [],
    })
    expect(resolved.active).toEqual(['extra_time'])
    expect(resolved.locked).toEqual(['extra_time'])
    expect(resolved.available).toEqual([])
  })

  it('never activates a preference the profile does not allow', () => {
    const resolved = resolveExamAids({
      profileAllowed: ['reading_support'],
      userPrefs: ['extra_time'],
    })
    expect(resolved.active).toEqual([])
  })

  it('reports an unknown aid name instead of dropping it silently', () => {
    const resolved = resolveExamAids({
      profileAllowed: ['extra_time', 'more_time'],
      userPrefs: ['bigger_font'],
    })
    expect(resolved.unknown).toEqual(['more_time', 'bigger_font'])
    expect(resolved.active).toEqual([])
  })

  it('knows every aid in the catalog and nothing else', () => {
    const resolved = resolveExamAids({ profileAllowed: [...EXAM_AIDS] })
    expect(resolved.unknown).toEqual([])
    expect(resolved.available.length).toBe(EXAM_AIDS.length)
  })
})

describe('the results screen (ARE-124)', () => {
  it('leads with score and next step', () => {
    const view = examResultsView({ score: '٧٢٫٥', nextStep: 'Review section two' })
    expect(view.showScore).toBe(true)
    expect(view.showNextStep).toBe(true)
    expect(view.expanded).toBe(false)
  })

  it('keeps the breakdown one tap away, never gone', () => {
    expect(examResultsView({ score: '10', nextStep: 'Retry' }).breakdownAvailable).toBe(true)
    expect(
      examResultsView({ score: '10', nextStep: 'Retry', wantsFullBreakdown: true }).expanded,
    ).toBe(true)
  })

  it('does not offer a breakdown an exam does not have', () => {
    const view = examResultsView({
      score: '10',
      nextStep: 'Retry',
      hasBreakdown: false,
      wantsFullBreakdown: true,
    })
    expect(view.breakdownAvailable).toBe(false)
    expect(view.expanded).toBe(false)
  })

  it('hides an empty next step rather than showing a blank row', () => {
    expect(examResultsView({ score: '10', nextStep: '   ' }).showNextStep).toBe(false)
  })
})

describe('the self-test behind the statement page (ARE-126)', () => {
  it('covers every entry from ARE-120 to ARE-126', () => {
    const covered = new Set(EXAM_ACCESSIBILITY_SELF_TEST.flatMap((check) => check.areIds))
    for (const id of [
      'ARE-120',
      'ARE-121',
      'ARE-122',
      'ARE-123',
      'ARE-124',
      'ARE-125',
      'ARE-126',
    ]) {
      expect(covered.has(id)).toBe(true)
    }
  })

  it('keeps passed, failed and unrun checks apart', () => {
    const summary = selfTestSummary({ 'screen-reader-flow': true, 'keyboard-only': false })
    expect(summary.passed).toEqual(['screen-reader-flow'])
    expect(summary.failed).toEqual(['keyboard-only'])
    expect(summary.unknown.length).toBe(EXAM_ACCESSIBILITY_SELF_TEST.length - 2)
  })

  it('counts every check as unrun when nothing has been run', () => {
    expect(selfTestSummary().unknown.length).toBe(EXAM_ACCESSIBILITY_SELF_TEST.length)
  })
})
