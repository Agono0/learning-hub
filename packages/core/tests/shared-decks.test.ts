import { describe, expect, it } from 'vitest'
import { filterContentSafety } from '../src/online/index'
import {
  AGGREGATE_KEYS,
  MAX_SHARED_DECKS,
  aggregate,
  applyUpdateToCopy,
  authorLabel,
  diffSnapshot,
  mayRemoveShare,
  mayShare,
  postComment,
  previousVersionKept,
  pushUpdate,
  removeComment,
  shareDeck,
  type SourceDeck,
} from '../src/shared-decks/rules'

const deck: SourceDeck = {
  id: 'd',
  ownerId: 'u',
  cards: [
    { id: '1', front: 'a', back: 'b' },
    { id: '2', front: 'c', back: 'd' },
  ],
  notes: 'private',
  reviewHistory: [1],
}
const guildMember = { kind: 'guild' as const, role: 'member' as const }
const clean = (t: string) => filterContentSafety(t)

describe('share and remove permissions', () => {
  it('lets any guild member share, and only officers or the owner remove', () => {
    expect(mayShare(guildMember)).toBe(true)
    expect(mayRemoveShare(guildMember, false)).toBe(false)
    expect(mayRemoveShare(guildMember, true)).toBe(true)
    expect(mayRemoveShare({ kind: 'guild', role: 'officer' }, false)).toBe(true)
  })
  it('limits course sharing to teachers and allowed learners', () => {
    expect(mayShare({ kind: 'course', role: 'teacher' })).toBe(true)
    expect(mayShare({ kind: 'course', role: 'learner' })).toBe(false)
    expect(mayShare({ kind: 'course', role: 'learner', learnerDecksAllowed: true })).toBe(true)
  })
})

describe('sharing', () => {
  it('snapshots without notes or history and records no card text', () => {
    const r = shareDeck(deck, 'u', 'g', guildMember, 0, clean, 5)
    if (!r.ok) throw new Error('x')
    expect(JSON.stringify(r.snapshot)).not.toContain('private')
    expect(r.snapshot.cards).toHaveLength(2)
    expect(JSON.stringify(r.record)).not.toContain('"front"')
  })
  it('refuses a non owner, a forbidden role, the cap, and a blocked card by id', () => {
    expect(shareDeck(deck, 'x', 'g', guildMember, 0, clean, 0)).toEqual({
      ok: false,
      error: { code: 'not_owner' },
    })
    expect(shareDeck(deck, 'u', 'g', { kind: 'course', role: 'learner' }, 0, clean, 0).ok).toBe(
      false,
    )
    expect(shareDeck(deck, 'u', 'g', guildMember, MAX_SHARED_DECKS, clean, 0)).toEqual({
      ok: false,
      error: { code: 'cap', max: 20 },
    })
    expect(shareDeck(deck, 'u', 'g', guildMember, 0, (t) => ({ isClean: t !== 'c' }), 0)).toEqual({
      ok: false,
      error: { code: 'blocked_card', cardId: '2' },
    })
  })
})

describe('updates', () => {
  const snap = () => {
    const r = shareDeck(deck, 'u', 'g', guildMember, 0, clean, 0)
    if (!r.ok) throw new Error('x')
    return r.snapshot
  }
  it('counts added, changed and removed', () => {
    expect(
      diffSnapshot(deck.cards, [
        { id: '1', front: 'a2', back: 'b' },
        { id: '3', front: 'n', back: 'n' },
      ]),
    ).toEqual({ added: 1, changed: 1, removed: 1 })
  })
  it('bumps the version and sends a notice without card text', () => {
    const r = pushUpdate(
      snap(),
      { ...deck, cards: [...deck.cards, { id: '3', front: 'zzz', back: 'q' }] },
      'u',
      clean,
      false,
      9,
    )
    if (!r.ok) throw new Error('x')
    expect(r.snapshot.version).toBe(2)
    expect(r.notice).toBe('Deck updated: 1 added, 0 changed, 0 removed.')
    expect(r.notice).not.toContain('zzz')
  })
  it('needs a second confirmation to remove more than half', () => {
    const next = { ...deck, cards: [] }
    expect(pushUpdate(snap(), next, 'u', clean, false, 1)).toEqual({
      ok: false,
      error: { code: 'confirm_required', removed: 2 },
    })
    const half = { ...deck, cards: [] }
    expect(pushUpdate(snap(), half, 'u', clean, true, 1).ok).toBe(true)
    expect(pushUpdate(snap(), deck, 'other', clean, false, 1).ok).toBe(false)
  })
  it('archives a removed card in a copy and keeps previous versions for 30 days', () => {
    const out = applyUpdateToCopy([{ id: '1' }, { id: '2' }], new Set(['1']))
    expect(out).toEqual([
      { id: '1', archived: false },
      { id: '2', archived: true },
    ])
    expect(previousVersionKept(0, 30 * 86_400_000 - 1)).toBe(true)
    expect(previousVersionKept(0, 30 * 86_400_000)).toBe(false)
  })
})

describe('aggregate and comments', () => {
  it('is counts only and shows zero', () => {
    expect(aggregate([])).toEqual({ membersStudied: 0, totalReviews: 0 })
    const a = aggregate([{ reviews: 3 }, { reviews: 0 }, { reviews: 4 }])
    expect(a).toEqual({ membersStudied: 2, totalReviews: 7 })
    expect(Object.keys(a).sort()).toEqual([...AGGREGATE_KEYS].sort())
  })
  it('keeps comments off by default and enforces card, length and filter', () => {
    const ids = new Set(['1'])
    const input = { id: 'c', cardId: '1', text: 'nice' }
    expect(postComment(false, ids, input, clean)).toEqual({ ok: false, error: 'off' })
    expect(postComment(true, ids, { ...input, cardId: '9' }, clean)).toEqual({
      ok: false,
      error: 'unknown_card',
    })
    expect(postComment(true, ids, { ...input, text: 'x'.repeat(501) }, clean)).toEqual({
      ok: false,
      error: 'too_long',
    })
    const ok = postComment(true, ids, input, clean)
    expect(ok.ok && removeComment(ok.comment, 'off_topic')).toMatchObject({
      removed: true,
      text: '',
      reasonCode: 'off_topic',
    })
  })
  it('swaps a deleted author for a fixed label', () => {
    expect(authorLabel(true, 'Sam')).toBe('Sam')
    expect(authorLabel(false, 'Sam')).toBe('Removed author')
  })
})
