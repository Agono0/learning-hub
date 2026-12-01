/**
 * Peer review rules (spec 09 COL-1070 to COL-1075): who may be asked, what makes a rubric usable,
 * when a review is still editable, what the author sees, and what a teacher may remove.
 */
import { describe, expect, it } from 'vitest'
import {
  EDIT_WINDOW_MS,
  MAX_CRITERIA,
  MAX_CRITERION_COMMENT,
  MAX_REVIEWERS,
  REVIEWER_LEVEL,
  averageScore,
  canEditReview,
  canWithdraw,
  cancellingEndsAccess,
  changedSinceReview,
  modeEditable,
  reviewOverdue,
  reviewPhase,
  reviewRemoval,
  reviewRequestProblem,
  reviewSafetyProblem,
  reviewerIdForAudience,
  reviewerLabel,
  rubricComplete,
  rubricEditable,
  rubricProblem,
  versionForReview,
  visibleToAuthor,
  type RubricCriterion,
  type RubricScore,
} from '../src/reviews/index'

const rubric: RubricCriterion[] = [{ name: 'Clarity' }, { name: 'Evidence' }]
const scores: RubricScore[] = [
  { index: 0, score: 3 },
  { index: 1, score: 4 },
]
const now = 1_700_000_000_000

describe('a review request', () => {
  it('asks one to five classmates, never the author, never the same person twice', () => {
    const base = { authorId: 'ann', nowMs: now }
    expect(reviewRequestProblem({ ...base, reviewerIds: [] })).toBe('reviews.count')
    expect(
      reviewRequestProblem({
        ...base,
        reviewerIds: Array.from({ length: MAX_REVIEWERS + 1 }, (_, i) => `p${i}`),
      }),
    ).toBe('reviews.count')
    expect(reviewRequestProblem({ ...base, reviewerIds: ['bob', 'bob'] })).toBe('reviews.duplicate')
    expect(reviewRequestProblem({ ...base, reviewerIds: ['ann'] })).toBe('reviews.self')
    expect(reviewRequestProblem({ ...base, reviewerIds: ['bob', 'cat'] })).toBeNull()
  })

  it('gives reviewers comment access only, so they never edit the page', () => {
    expect(REVIEWER_LEVEL).toBe('comment')
  })

  it('marks a passed due date without blocking the review', () => {
    expect(reviewOverdue(now - 1, now)).toBe(true)
    expect(reviewOverdue(now + 1, now)).toBe(false)
    expect(reviewOverdue(null, now)).toBe(false)
  })

  it('ends every reviewer access when cancelled', () => {
    expect(cancellingEndsAccess()).toEqual({ accessEnded: true })
  })
})

describe('a rubric', () => {
  it('needs one to ten named criteria and bounded comments', () => {
    expect(rubricProblem([])).toBe('rubric.criteria')
    expect(rubricProblem(Array.from({ length: MAX_CRITERIA + 1 }, () => ({ name: 'x' })))).toBe(
      'rubric.criteria',
    )
    expect(rubricProblem([{ name: '   ' }])).toBe('rubric.name')
    expect(rubricProblem([{ name: 'x', comment: 'a'.repeat(MAX_CRITERION_COMMENT + 1) }])).toBe(
      'rubric.comment',
    )
    expect(rubricProblem(rubric)).toBeNull()
  })

  it('is fixed once the first review lands', () => {
    expect(rubricEditable(null)).toBe(true)
    expect(rubricEditable(now)).toBe(false)
  })

  it('must be scored on every criterion before submitting', () => {
    expect(rubricComplete(rubric, scores)).toBe(true)
    expect(rubricComplete(rubric, [scores[0]])).toBe(false)
    expect(
      rubricComplete(rubric, [
        { index: 0, score: 3 },
        { index: 0, score: 4 },
      ]),
    ).toBe(false)
    expect(rubricComplete(rubric, [{ index: 0, score: 0 }, scores[1]])).toBe(false)
    expect(rubricComplete(rubric, [{ index: 0, score: 5 }, scores[1]])).toBe(false)
  })

  it('averages to one decimal place, and reports nothing for an empty rubric', () => {
    expect(averageScore(scores)).toBe(3.5)
    expect(averageScore([])).toBeNull()
  })
})

describe('a submitted review', () => {
  const submitted = { status: 'submitted' as const, submittedAtMs: now, openedAtMs: null }

  it('stays editable for fifteen minutes', () => {
    expect(canEditReview(submitted, now + EDIT_WINDOW_MS)).toBe(true)
    expect(canEditReview(submitted, now + EDIT_WINDOW_MS + 1)).toBe(false)
  })

  it('is hidden from the author until it is submitted', () => {
    expect(visibleToAuthor({ status: 'draft', submittedAtMs: null, openedAtMs: null })).toBe(false)
    expect(visibleToAuthor(submitted)).toBe(true)
  })

  it('can be taken back only before the author opens it', () => {
    expect(canWithdraw(submitted)).toBe(true)
    expect(canWithdraw({ ...submitted, openedAtMs: now + 1 })).toBe(false)
  })

  it('reads as a draft, then editable, then locked, and withdrawn stays withdrawn', () => {
    expect(reviewPhase({ status: 'draft', submittedAtMs: null, openedAtMs: null }, now)).toBe(
      'draft',
    )
    expect(reviewPhase(submitted, now + 1)).toBe('editable')
    expect(reviewPhase(submitted, now + EDIT_WINDOW_MS + 1)).toBe('locked')
    expect(
      reviewPhase({ status: 'withdrawn', submittedAtMs: now, openedAtMs: null }, now + 1),
    ).toBe('withdrawn')
  })

  it('tells the author when the page changed after the review', () => {
    const review = { versionId: 'v-1' }
    expect(changedSinceReview(review, 'v-1')).toBe(false)
    expect(changedSinceReview(review, 'v-2')).toBe(true)
    expect(versionForReview({ pageVersionId: 'v-1', pageId: 'p1', submittedAtMs: now })).toEqual({
      versionId: 'v-1',
      pageId: 'p1',
      reviewedAtMs: now,
    })
  })
})

describe('reviewer names', () => {
  it('names the reviewer in named mode and hides them in anonymous mode', () => {
    const reviewer = { reviewerId: 'bob', name: 'Bob' }
    expect(reviewerLabel({ mode: 'named', index: 0, reviewer })).toBe('Bob')
    const anonymous = reviewerLabel({ mode: 'anonymous', index: 2, reviewer })
    expect(anonymous).toBe('Reviewer 3')
    expect(reviewerIdForAudience({ mode: 'anonymous', reviewerId: 'bob' })).toBeNull()
    expect(reviewerIdForAudience({ mode: 'anonymous', reviewerId: 'bob', forTeacher: true })).toBe(
      'bob',
    )
  })

  it('keeps the mode fixed once a review is submitted', () => {
    expect(modeEditable(null)).toBe(true)
    expect(modeEditable(now)).toBe(false)
  })
})

describe('review safety', () => {
  const safe = {
    text: 'Clear and well argued',
    blocked: false,
    reviewerYoung: false,
    sameClassGroup: true,
  }

  it('passes a clean review', () => {
    expect(reviewSafetyProblem(safe)).toBeNull()
  })

  it('keeps a young reviewer inside their class group', () => {
    expect(reviewSafetyProblem({ ...safe, reviewerYoung: true, sameClassGroup: false })).toBe(
      'reviews.class-group',
    )
  })

  it('refuses text the content filter blocks', () => {
    expect(reviewSafetyProblem({ ...safe, blocked: true })).toBe('review_blocked')
  })

  it('lets a teacher remove a review and records it, and nobody else', () => {
    expect(
      reviewRemoval({ reviewId: 'r1', actorId: 'teacher', actorIsTeacher: false, nowMs: now }),
    ).toBeNull()
    expect(
      reviewRemoval({ reviewId: 'r1', actorId: 'teacher', actorIsTeacher: true, nowMs: now }),
    ).toEqual({ kind: 'review.removed', reviewId: 'r1', actorId: 'teacher', atMs: now })
  })
})
