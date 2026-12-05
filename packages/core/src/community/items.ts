/**
 * Community library items (spec SOC-701, SOC-702). Pure rules. Sharing is opt in, the author states
 * in one line that the content is theirs to share, a shared item is a snapshot of the cards at that
 * moment, and card text passes the existing safety filter before anything is listed. A listing is a
 * recorded decision with an outcome and a reason, never a private judgement with no trace.
 */
import { filterContentSafety } from '../online/index'

export const ITEM_KINDS = ['deck', 'card_set', 'quiz'] as const
export type ItemKind = (typeof ITEM_KINDS)[number]

export type ItemState = 'pending' | 'listed' | 'changes_requested' | 'rejected' | 'unshared'
export const REVIEW_REASONS = ['safety', 'no_answer', 'missing_language', 'links', 'other'] as const
export type ReviewReason = (typeof REVIEW_REASONS)[number]

export interface ItemCard {
  prompt: string
  answer: string
}

export type ItemError =
  | { code: 'bad_kind' }
  | { code: 'rights_required' }
  | { code: 'no_cards' }
  | { code: 'no_answer'; cardIndex: number }
  | { code: 'blocked_card'; cardIndex: number; word: string }
  | { code: 'self_review' }
  | { code: 'bad_reason' }
  | { code: 'not_reviewable' }

/** A shared item is one of the three kinds the community schema already knows. */
export function validKind(kind: string): kind is ItemKind {
  return (ITEM_KINDS as readonly string[]).includes(kind)
}

/** Sharing is off by default and the ownership line is never pre-ticked. */
export function canShare(input: {
  rightsConfirmed: boolean
}): { ok: true } | { ok: false; error: ItemError } {
  return input.rightsConfirmed ? { ok: true } : { ok: false, error: { code: 'rights_required' } }
}

/**
 * The automated checks that run before a review: a card needs an answer, and every card passes the
 * safety filter. A blocked card names itself so the author can fix that card, not guess.
 */
export function checkCards(cards: ItemCard[]): { ok: true } | { ok: false; error: ItemError } {
  if (cards.length === 0) return { ok: false, error: { code: 'no_cards' } }
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i]!
    if (!card.answer.trim()) return { ok: false, error: { code: 'no_answer', cardIndex: i } }
    const text = `${card.prompt} ${card.answer}`
    const safety = filterContentSafety(text)
    if (!safety.isClean) {
      const word = text.match(/\b(spam|scam|phishing|hack|exploit|malware|warez)\b/i)?.[0] ?? ''
      return { ok: false, error: { code: 'blocked_card', cardIndex: i, word: word.toLowerCase() } }
    }
  }
  return { ok: true }
}

/** A shared item keeps the cards as they were: later edits to the author's copy change nothing. */
export function snapshotCards(cards: ItemCard[]): ItemCard[] {
  return cards.map((c) => ({ prompt: c.prompt, answer: c.answer }))
}

/** Only listed items appear in search. */
export function isListed(state: ItemState): boolean {
  return state === 'listed'
}

/**
 * The automated checks decide whether a human has to look: a flagged check or a new author sends
 * the item to review, and the record says which path was taken.
 */
export function needsHumanReview(
  automatedOk: boolean,
  authorIsNew: boolean,
): 'automated_only' | 'human' {
  return automatedOk && !authorIsNew ? 'automated_only' : 'human'
}

/** A reviewer never reviews their own item, and a decision carries a reason from the fixed list. */
export function canReview(input: {
  reviewerId: string
  authorId: string
  state: ItemState
  reason: string
}): { ok: true } | { ok: false; error: ItemError } {
  if (input.reviewerId === input.authorId) return { ok: false, error: { code: 'self_review' } }
  if (input.state !== 'pending' && input.state !== 'changes_requested') {
    return { ok: false, error: { code: 'not_reviewable' } }
  }
  if (!(REVIEW_REASONS as readonly string[]).includes(input.reason)) {
    return { ok: false, error: { code: 'bad_reason' } }
  }
  return { ok: true }
}

/** A changes requested item stays editable and can be resubmitted; a rejection closes the snapshot. */
export function nextState(decision: 'list' | 'changes' | 'reject'): ItemState {
  if (decision === 'list') return 'listed'
  return decision === 'changes' ? 'changes_requested' : 'rejected'
}
