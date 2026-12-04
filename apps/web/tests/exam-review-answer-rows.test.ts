/**
 * The review screen folds the grader's accepted spellings so one answer is not
 * printed twice (Q3 of the sitting review). The fold is display only: the state
 * word on the row still comes from `line.correct`, which the grader set from the
 * raw comparison. These tests hold both halves of that: one row when the learner
 * wrote an accepted spelling, two rows when they did not, and the state word
 * following `correct` rather than the match.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/link', () => ({
  default: (props: { href?: string; children?: React.ReactNode }) =>
    React.createElement('a', { href: props.href }, props.children),
}))
vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: undefined, isLoading: true, error: null }),
}))
vi.mock('@/lib/transport', () => ({ apiGet: async () => ({}) }))
// The hook returns the value itself, not a [value, setter] pair. Nothing here
// reads it (ReviewLineView takes `t` as a prop), but a tuple would be a trap.
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))

import { ReviewLineView } from '@/components/exam-profiles/ExamReviewPanel'
import type { ReviewLine } from '@learning-hub/core/exam-profiles'

/** The catalog key is returned as itself, so the labels can be asserted. */
const t = (key: string) => key

const line = (over: Partial<ReviewLine> = {}): ReviewLine => ({
  cardId: 55,
  sectionId: 'writing',
  type: 'text',
  prompt: 'Rewrite the sentence in the passive voice.',
  options: null,
  given: 'The letter was written by her.',
  correctIndex: null,
  accepted: ['The letter was written by her.', 'The letter was written by her'],
  correct: true,
  answered: true,
  excluded: false,
  policyApplied: null,
  ...over,
})

const render = (l: ReviewLine) =>
  renderToStaticMarkup(React.createElement(ReviewLineView, { line: l, index: 3, t }))

const rows = (html: string) => html.match(/<dd/g)?.length ?? 0
const occurrences = (html: string, text: string) => html.split(text).length - 1

describe('the answer rows of one reviewed question', () => {
  it('prints one row labelled both answers when the learner wrote an accepted spelling', () => {
    const html = render(line())
    expect(html).toContain('data-state="right"')
    expect(rows(html)).toBe(1)
    expect(html).toContain('exam.review.yourAnswer · exam.review.accepted')
    // The sentence is printed once, not once per accepted spelling.
    expect(occurrences(html, 'The letter was written by her')).toBe(1)
  })

  it("keeps the learner's own row when the answer differs by a letter", () => {
    const html = render(
      line({
        given: 'The letter was wrote by her.',
        accepted: ['The letter was written by her.'],
        correct: false,
      }),
    )
    expect(html).toContain('data-state="wrong"')
    expect(rows(html)).toBe(2)
    expect(html).toContain('The letter was wrote by her.')
    expect(html).toContain('The letter was written by her.')
    expect(html).not.toContain('exam.review.yourAnswer · exam.review.accepted')
  })

  it('takes the state from line.correct, not from whether the answers match', () => {
    // Matching after the fold, but the grader kept the full stop significant.
    const merged = render(
      line({
        given: 'The letter was written by her.',
        accepted: ['The letter was written by her'],
        correct: false,
      }),
    )
    expect(rows(merged)).toBe(1)
    expect(merged).toContain('data-state="wrong"')
    // Marked right while the learner's text is not one of the accepted spellings.
    const apart = render(line({ given: 'ذهب', accepted: ['يذهب'], correct: true }))
    expect(rows(apart)).toBe(2)
    expect(apart).toContain('data-state="right"')
  })
})

describe('the other row shapes of one reviewed question', () => {
  it('shows a blank line as blank and still prints the accepted answers', () => {
    const html = render(line({ given: null, answered: false, correct: false }))
    expect(html).toContain('data-state="blank"')
    expect(html).toContain('exam.review.noAnswer')
    expect(rows(html)).toBe(2)
    expect(html).toContain('exam.review.accepted')
  })

  it('keeps the late note on an excluded line and never marks it right', () => {
    const html = render(line({ correct: false, excluded: true }))
    expect(html).toContain('data-state="wrong"')
    expect(html).toContain('exam.review.late')
  })

  it('labels a picked option that is the key with both labels, once', () => {
    const html = render(
      line({
        options: ['يذهب', 'يذهبوا'],
        given: 0,
        correctIndex: 0,
        accepted: [],
        correct: true,
      }),
    )
    expect(html).toContain('data-state="right"')
    expect(occurrences(html, 'exam.review.yourAnswer · exam.review.correctAnswer')).toBe(1)
    // The keyed option prints once, and the option the learner did not pick carries no label.
    expect(occurrences(html, 'يذهبوا')).toBe(1)
    expect(occurrences(html, '>يذهب<')).toBe(1)
  })
})
