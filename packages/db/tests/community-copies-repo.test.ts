/** Copies: one per copier, the credit rule, the withdrawn notice and the account deletion path. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/community-copies')
let I: typeof import('../src/repos/community-items')
let db: import('../src/index').LearningHubDB
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const cards = [
  { prompt: '2 + 2', answer: '4' },
  { prompt: '3 + 3', answer: '6' },
]
const share = (id: string) =>
  I.shareItem(
    {
      id,
      author: 'ann',
      kind: 'deck',
      language: 'en',
      licenceLine: 'CC BY 4.0',
      rightsConfirmed: true,
      cards,
    },
    NOW,
    db,
  )

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cc-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/community-copies')
  I = await import('../src/repos/community-items')
  const { communityItems, communityReviews, communityCopies } = await import('../src/schema')
  db.delete(communityCopies).run()
  db.delete(communityReviews).run()
  db.delete(communityItems).run()
})

describe('copying', () => {
  it('copies a listed item and counts the author once per copier, not per copy', () => {
    share('i1')
    expect(R.copyItem({ itemId: 'i1', copier: 'sam', deckId: 'd1' }, NOW, db).ok).toBe(false)
    I.reviewItem({ id: 'i1', reviewer: 'lea', decision: 'list', reason: 'other' }, NOW, db)
    expect(R.copyItem({ itemId: 'i1', copier: 'sam', deckId: 'd1' }, NOW, db).ok).toBe(true)
    const again = R.copyItem({ itemId: 'i1', copier: 'sam', deckId: 'd2' }, NOW + 1, db)
    expect(again.ok && again.newCopy).toBe(false)
    expect(I.itemFor('i1', db)!.copyCount).toBe(1)
    expect(R.copiesOf('sam', db)).toHaveLength(1)
  })

  it('refuses a copy when the copier own library is full', () => {
    share('i1')
    I.reviewItem({ id: 'i1', reviewer: 'lea', decision: 'list', reason: 'other' }, NOW, db)
    const first = R.copyItem({ itemId: 'i1', copier: 'sam', deckId: 'd1', limit: 1 }, NOW, db)
    expect(first.ok).toBe(true)
    share('i2')
    I.reviewItem({ id: 'i2', reviewer: 'lea', decision: 'list', reason: 'other' }, NOW, db)
    expect(R.copyItem({ itemId: 'i2', copier: 'sam', deckId: 'd2', limit: 1 }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'library_full' },
    })
  })
})

describe('credit', () => {
  it('keeps the credit on the copy and only hides it from the copier own view', () => {
    share('i1')
    I.reviewItem({ id: 'i1', reviewer: 'lea', decision: 'list', reason: 'other' }, NOW, db)
    const made = R.copyItem({ itemId: 'i1', copier: 'sam', deckId: 'd1' }, NOW, db)
    const copy = made.ok ? made.copy : null
    expect(copy!.credit).toContain('ann')
    expect(R.setCreditVisible({ id: copy!.id, copier: 'sam', visible: false }, db).ok).toBe(true)
    expect(R.copiesOf('sam', db)[0]!.creditVisible).toBe(false)
    expect(R.setCreditVisible({ id: copy!.id, copier: 'ann', visible: true }, db)).toEqual({
      ok: false,
      error: { code: 'not_copier' },
    })
  })
})

describe('withdrawn original and account deletion', () => {
  it('leaves the copy readable with a notice once the original is unshared', () => {
    share('i1')
    I.reviewItem({ id: 'i1', reviewer: 'lea', decision: 'list', reason: 'other' }, NOW, db)
    R.copyItem({ itemId: 'i1', copier: 'sam', deckId: 'd1' }, NOW, db)
    I.unshareItem({ id: 'i1', author: 'ann' }, NOW, db)
    const mine = R.copiesOf('sam', db)
    expect(mine).toHaveLength(1)
    expect(mine[0]!.withdrawn).toBe(true)
  })

  it('deletes a copier copies with the account and puts the author count back', () => {
    share('i1')
    I.reviewItem({ id: 'i1', reviewer: 'lea', decision: 'list', reason: 'other' }, NOW, db)
    R.copyItem({ itemId: 'i1', copier: 'sam', deckId: 'd1' }, NOW, db)
    R.copyItem({ itemId: 'i1', copier: 'kim', deckId: 'd2' }, NOW, db)
    expect(I.itemFor('i1', db)!.copyCount).toBe(2)
    expect(R.deleteCopiesFor('sam', db)).toBe(1)
    expect(I.itemFor('i1', db)!.copyCount).toBe(1)
    expect(R.copiesOf('sam', db)).toEqual([])
  })
})
