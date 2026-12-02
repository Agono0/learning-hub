/**
 * The flashcard mock compares typed Arabic answers after the spec's
 * normalisation (ARE-041), so a learner who omits a diacritic or a tatweel is
 * not marked wrong for a word they wrote correctly.
 *
 * The comparison reuses `normalizeArabicAnswer` from
 * packages/core/src/exam-sim/answer-policy.ts and then the shared `matchText`
 * from packages/core/src/practice/text.ts. Nothing here adds negative marking,
 * numeric tolerance or a per-type grader: it is the normalise-then-compare step
 * and nothing else.
 */
import { describe, expect, it } from 'vitest'
import { matchTypedAnswer } from '../src/exam-sim/answer-policy'
import { matchText } from '../src/practice/text'

const word = 'الكتاب'

describe('typed answer comparison in the flashcard mock', () => {
  it('matches the same word with and without diacritics', () => {
    expect(matchTypedAnswer('الكِتَاب', [word])).toBe('exact')
    expect(matchTypedAnswer(word, ['الكِتَاب'])).toBe('exact')
  })

  it('matches the same word with and without tatweel', () => {
    expect(matchTypedAnswer('الكـتاب', [word])).toBe('exact')
    expect(matchTypedAnswer('الكــتاب', [word])).toBe('exact')
    // Before this change: one tatweel survived only because the typo budget
    // happened to forgive it, and two were marked wrong. The fold is what makes
    // both correct, not the budget.
    expect(matchText('الكـتاب', [word], true)).toBe('typo')
    expect(matchText('الكــتاب', [word], true)).toBe('none')
  })

  it('does not match a different word', () => {
    expect(matchTypedAnswer('القلم', [word])).toBe('none')
  })

  it('keeps the typo budget for a near miss', () => {
    expect(matchTypedAnswer('الكتتب', [word])).toBe('typo')
  })

  it('grades strict when asked, so a mark task can still test the marks', () => {
    expect(matchTypedAnswer('الكِتَاب', [word], 'strict')).toBe('none')
  })
})
