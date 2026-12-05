/** Community items: the rights line, the card checks, the snapshot and the review rules. */
import { describe, expect, it } from 'vitest'
import {
  canReview,
  canShare,
  checkCards,
  isListed,
  needsHumanReview,
  nextState,
  snapshotCards,
  validKind,
} from '../src/community'

const cards = [
  { prompt: '2 + 2', answer: '4' },
  { prompt: '3 + 3', answer: '6' },
]

describe('sharing', () => {
  it('refuses a share with the rights line unticked and refuses an unknown kind', () => {
    expect(canShare({ rightsConfirmed: false })).toEqual({
      ok: false,
      error: { code: 'rights_required' },
    })
    expect(canShare({ rightsConfirmed: true })).toEqual({ ok: true })
    expect(validKind('deck')).toBe(true)
    expect(validKind('flashcard_video')).toBe(false)
  })

  it('refuses an empty item and one with a card that has no answer', () => {
    expect(checkCards([])).toEqual({ ok: false, error: { code: 'no_cards' } })
    expect(checkCards([...cards, { prompt: 'why', answer: ' ' }])).toEqual({
      ok: false,
      error: { code: 'no_answer', cardIndex: 2 },
    })
  })

  it('names the blocked card rather than the whole item', () => {
    const blocked = [...cards, { prompt: 'get free malware here', answer: 'click' }]
    const res = checkCards(blocked)
    expect(res.ok).toBe(false)
    if (!res.ok && res.error.code === 'blocked_card') {
      expect(res.error.cardIndex).toBe(2)
      expect(res.error.word).toBe('malware')
    }
  })

  it('takes a snapshot so later edits to the author copy change nothing', () => {
    const snap = snapshotCards(cards)
    cards[0]!.answer = 'five'
    expect(snap[0]!.answer).toBe('4')
    cards[0]!.answer = '4'
  })
})

describe('review', () => {
  it('only listed items appear in search', () => {
    expect(isListed('listed')).toBe(true)
    expect(isListed('pending')).toBe(false)
    expect(isListed('rejected')).toBe(false)
  })

  it('sends a flagged check or a new author to a person, and says which path ran', () => {
    expect(needsHumanReview(true, false)).toBe('automated_only')
    expect(needsHumanReview(false, false)).toBe('human')
    expect(needsHumanReview(true, true)).toBe('human')
  })

  it('refuses a self review, a settled item and a reason outside the list', () => {
    expect(
      canReview({ reviewerId: 'ann', authorId: 'ann', state: 'pending', reason: 'safety' }),
    ).toEqual({ ok: false, error: { code: 'self_review' } })
    expect(
      canReview({ reviewerId: 'lea', authorId: 'ann', state: 'listed', reason: 'safety' }),
    ).toEqual({ ok: false, error: { code: 'not_reviewable' } })
    expect(
      canReview({ reviewerId: 'lea', authorId: 'ann', state: 'pending', reason: 'vibes' }),
    ).toEqual({ ok: false, error: { code: 'bad_reason' } })
    expect(
      canReview({ reviewerId: 'lea', authorId: 'ann', state: 'pending', reason: 'safety' }),
    ).toEqual({
      ok: true,
    })
  })

  it('maps a decision to its state', () => {
    expect(nextState('list')).toBe('listed')
    expect(nextState('changes')).toBe('changes_requested')
    expect(nextState('reject')).toBe('rejected')
  })
})
