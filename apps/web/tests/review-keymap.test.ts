/**
 * Spec 10.93 (RVK-001): the review session's fixed key set. The point of the test is parity — a
 * session driven by keys alone must produce exactly the grades the pointer path produces — plus the
 * stand-downs that keep a key from acting on a card the learner cannot see.
 */
import { describe, it, expect } from 'vitest'
import { resolveReviewKey, REVIEW_KEY_ROWS, type ReviewKeyContext } from '../app/review/keymap'

const base: ReviewKeyContext = {
  key: '',
  revealed: false,
  blind: false,
  exerciseCard: false,
  correctionsPending: false,
  blocked: false,
  referenceOpen: false,
  hasUndo: false,
  target: 'other',
}

const ctx = (over: Partial<ReviewKeyContext>): ReviewKeyContext => ({ ...base, ...over })

describe('review keymap', () => {
  it('runs a whole session by keys alone, matching the pointer path', () => {
    const pointer = [1, 3, 4]

    const keyed: number[] = []
    let revealed = false
    for (const key of [' ', '1', ' ', '3', ' ', '4']) {
      const action = resolveReviewKey(ctx({ key, revealed }))
      expect(action).not.toBeNull()
      if (action!.kind === 'reveal') revealed = true
      if (action!.kind === 'grade') {
        keyed.push(action!.grade)
        revealed = false
      }
    }

    expect(keyed).toEqual(pointer)
  })

  it('grades with the number row and with Enter once the answer is showing', () => {
    expect(resolveReviewKey(ctx({ key: '2', revealed: true }))).toEqual({ kind: 'grade', grade: 2 })
    expect(resolveReviewKey(ctx({ key: 'Enter', revealed: true }))).toEqual({
      kind: 'grade',
      grade: 3,
    })
    expect(resolveReviewKey(ctx({ key: 'Enter' }))).toEqual({ kind: 'reveal' })
  })

  it('ignores a grade key before the answer is shown', () => {
    expect(resolveReviewKey(ctx({ key: '4' }))).toBeNull()
  })

  it('grades blind on a delayed-feedback deck without a reveal', () => {
    expect(resolveReviewKey(ctx({ key: '3', blind: true }))).toEqual({ kind: 'grade', grade: 3 })
  })

  it('stands down entirely while a text field has focus', () => {
    for (const key of [' ', '1', '2', '3', '4', 'z', '?']) {
      expect(resolveReviewKey(ctx({ key, target: 'text' }))).toBeNull()
    }
  })

  it('stands down behind a blocking notice, an exercise card and the corrections screen', () => {
    expect(resolveReviewKey(ctx({ key: '3', revealed: true, blocked: true }))).toBeNull()
    expect(resolveReviewKey(ctx({ key: ' ', exerciseCard: true }))).toBeNull()
    expect(resolveReviewKey(ctx({ key: 'z', hasUndo: true, correctionsPending: true }))).toBeNull()
  })

  it('undoes with Z, and only when there is a grade to undo', () => {
    expect(resolveReviewKey(ctx({ key: 'z', hasUndo: true }))).toEqual({ kind: 'undo' })
    expect(resolveReviewKey(ctx({ key: 'Z', hasUndo: true }))).toEqual({ kind: 'undo' })
    expect(resolveReviewKey(ctx({ key: 'z', hasUndo: false }))).toBeNull()
  })

  it('opens and closes the reference overlay, and the overlay swallows the session keys', () => {
    expect(resolveReviewKey(ctx({ key: '?' }))).toEqual({ kind: 'reference', open: true })
    expect(resolveReviewKey(ctx({ key: '?', referenceOpen: true }))).toEqual({
      kind: 'reference',
      open: false,
    })
    expect(resolveReviewKey(ctx({ key: 'Escape', referenceOpen: true }))).toEqual({
      kind: 'reference',
      open: false,
    })
    expect(resolveReviewKey(ctx({ key: '3', revealed: true, referenceOpen: true }))).toBeNull()
  })

  it('lists every key it actually answers to in the reference', () => {
    const listed = REVIEW_KEY_ROWS.map((row) => row.keys).join(' ')
    expect(listed).toContain('space')
    expect(listed).toContain('1')
    expect(listed).toContain('z')
    expect(listed).toContain('?')
    expect(REVIEW_KEY_ROWS.every((row) => row.labelKey.startsWith('l6.reviewKeys.'))).toBe(true)
  })
})
