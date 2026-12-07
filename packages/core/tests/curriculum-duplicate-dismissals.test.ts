/** Dismissing a duplicate pair and the limits of the match (LMS-272..274). */
import { describe, expect, it } from 'vitest'
import {
  MATCH_HELP,
  dismiss,
  dismissedCount,
  findingQuestion,
  helpText,
  isDismissed,
  likelyIntended,
  scoreForLearner,
  shownScore,
  textHash,
} from '../src/curriculum/authoring/duplicate-dismissals'
import { en as syncQueueEn } from '../src/i18n/catalogs/lanes/sync-queue'

// The changed text is a catalog string, not a typed sentence: a test that writes the copy itself
// keeps asserting the old words after the app changes them.
const changedText = syncQueueEn['syncQueue.kind.edit'] as string

const pair = {
  courseId: 'c1',
  leftKey: 'e1',
  rightKey: 'e2',
  leftText: 'What is two plus two?',
  rightText: 'Two plus two equals what?',
}

describe('duplicate dismissals', () => {
  it('holds a dismissal until one side changes', () => {
    const saved = dismiss(pair, 100, [])
    expect(isDismissed(pair, saved)).toBe(true)
    expect(isDismissed({ ...pair, leftText: 'What is three plus three?' }, saved)).toBe(false)
  })

  it('reopens a pair when the text changes even slightly', () => {
    const saved = dismiss(pair, 100, [])
    expect(isDismissed({ ...pair, rightText: `${pair.rightText} ` }, saved)).toBe(true)
    expect(isDismissed({ ...pair, rightText: 'What does two plus two make?' }, saved)).toBe(false)
  })

  it('is per course, so the same pair elsewhere is still asked about', () => {
    const saved = dismiss(pair, 100, [])
    expect(isDismissed({ ...pair, courseId: 'c2' }, saved)).toBe(false)
    expect(dismissedCount(saved, 'c1')).toBe(1)
    expect(dismissedCount(saved, 'c2')).toBe(0)
  })

  it('replaces a dismissal instead of stacking a second one for the same pair', () => {
    const first = dismiss(pair, 100, [])
    const second = dismiss({ ...pair, leftText: changedText }, 200, first)
    expect(second).toHaveLength(1)
    expect(second[0]!.at).toBe(200)
    expect(isDismissed({ ...pair, leftText: changedText }, second)).toBe(true)
    expect(isDismissed(pair, second)).toBe(false)
  })
})

describe('what the match says', () => {
  it('asks a question rather than reporting an error', () => {
    expect(findingQuestion('en')).toContain('?')
    expect(findingQuestion('ar')).toContain('؟')
  })

  it('marks a pair in a review lesson as likely intended', () => {
    expect(likelyIntended({ inReviewLesson: true })).toBe(true)
    expect(likelyIntended({ inReviewLesson: false })).toBe(false)
  })

  it('states its limits in both languages', () => {
    expect(helpText('en')).toBe(MATCH_HELP.en)
    expect(helpText('en')).toContain('not meaning')
    expect(helpText('ar')).toContain('لا على المعنى')
  })

  it('rounds a score to two places and never shows one to a learner', () => {
    expect(shownScore(0.8234)).toBe(0.82)
    expect(shownScore(0.8999)).toBe(0.9)
    expect(scoreForLearner()).toBeNull()
  })

  it('hashes the same text the same way regardless of spacing', () => {
    expect(textHash('a  b')).toBe(textHash(' a b '))
    expect(textHash('a b')).not.toBe(textHash('a c'))
  })
})
