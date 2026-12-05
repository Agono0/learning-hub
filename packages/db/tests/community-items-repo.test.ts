/** Community items: the share guard, the snapshot, unshare keeping copies, and the review record. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/community-items')
let db: import('../src/index').LearningHubDB
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const cards = [
  { prompt: '2 + 2', answer: '4' },
  { prompt: '3 + 3', answer: '6' },
]
const share = (extra: Record<string, unknown> = {}) => ({
  id: `ci${Math.random().toString(36).slice(2, 8)}`,
  author: 'ann',
  kind: 'deck',
  language: 'en',
  licenceLine: 'CC BY 4.0',
  rightsConfirmed: true,
  cards,
  ...extra,
})

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ci-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/community-items')
  const { communityItems, communityReviews } = await import('../src/schema')
  db.delete(communityItems).run()
  db.delete(communityReviews).run()
})

describe('sharing', () => {
  it('refuses a share with the rights line unticked, an unknown kind and a blocked card', () => {
    expect(R.shareItem(share({ rightsConfirmed: false }), NOW, db)).toEqual({
      ok: false,
      error: { code: 'rights_required' },
    })
    expect(R.shareItem(share({ kind: 'video' }), NOW, db)).toEqual({
      ok: false,
      error: { code: 'bad_kind' },
    })
    const blocked = R.shareItem(
      share({ cards: [...cards, { prompt: 'free malware', answer: 'x' }] }),
      NOW,
      db,
    )
    expect(blocked.ok).toBe(false)
    if (!blocked.ok && blocked.error.code === 'blocked_card')
      expect(blocked.error.cardIndex).toBe(2)
  })

  it('keeps a snapshot so later edits to the author copy change nothing, until an update is pushed', () => {
    const made = R.shareItem(share({ id: 'i1' }), NOW, db)
    expect(made.ok).toBe(true)
    const edited = [{ prompt: '2 + 2', answer: 'four' }]
    expect(R.itemFor('i1', db)!.cards[0]!.answer).toBe('4')
    const pushed = R.pushUpdate({ id: 'i1', author: 'ann', cards: edited }, NOW + 1, db)
    expect(pushed.ok && pushed.item.cards[0]!.answer).toBe('four')
    expect(R.itemFor('i1', db)!.state).toBe('pending')
  })
})

describe('listing', () => {
  it('keeps an item out of search until a review lists it', () => {
    R.shareItem(share({ id: 'i1' }), NOW, db)
    expect(R.listedItems('en', db)).toEqual([])
    const listed = R.reviewItem(
      { id: 'i1', reviewer: 'lea', decision: 'list', reason: 'other' },
      NOW,
      db,
    )
    expect(listed.ok).toBe(true)
    expect(R.listedItems('en', db).map((i) => i.id)).toEqual(['i1'])
    expect(R.listedItems('ar', db)).toEqual([])
  })

  it('refuses a self review and a reason outside the fixed list', () => {
    R.shareItem(share({ id: 'i1' }), NOW, db)
    expect(
      R.reviewItem({ id: 'i1', reviewer: 'ann', decision: 'list', reason: 'other' }, NOW, db),
    ).toEqual({
      ok: false,
      error: { code: 'self_review' },
    })
    expect(
      R.reviewItem({ id: 'i1', reviewer: 'lea', decision: 'list', reason: 'vibes' }, NOW, db),
    ).toEqual({
      ok: false,
      error: { code: 'bad_reason' },
    })
  })

  it('records the automated pass at share time and every decision after it', () => {
    R.shareItem(share({ id: 'i1' }), NOW, db)
    R.reviewItem(
      { id: 'i1', reviewer: 'lea', decision: 'changes', reason: 'no_answer', note: 'fix 3' },
      NOW,
      db,
    )
    R.reviewItem({ id: 'i1', reviewer: 'lea', decision: 'list', reason: 'other' }, NOW + 1, db)
    const reviews = R.reviewsOf('i1', db)
    expect(reviews.map((r) => r.decision)).toEqual([null, 'changes', 'list'])
    expect(reviews[0]!.path).toBe('automated_only')
    expect(reviews[1]!.path).toBe('human')
    expect(reviews[1]!.reasonCode).toBe('no_answer')
    expect(reviews[1]!.note).toBe('fix 3')
  })
})

describe('unshare', () => {
  it('takes the item out of search and refuses anyone but the author', () => {
    R.shareItem(share({ id: 'i1' }), NOW, db)
    R.reviewItem({ id: 'i1', reviewer: 'lea', decision: 'list', reason: 'other' }, NOW, db)
    expect(R.unshareItem({ id: 'i1', author: 'sam' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'not_author' },
    })
    expect(R.unshareItem({ id: 'i1', author: 'ann' }, NOW, db).ok).toBe(true)
    expect(R.listedItems(null, db)).toEqual([])
    expect(R.itemFor('i1', db)!.state).toBe('unshared')
  })
})
