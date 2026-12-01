/** Reports: the upsert, the three report hide, reviewer only identity, closing, the rate limit. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/community-reports')
let I: typeof import('../src/repos/community-items')
let db: import('../src/index').LearningHubDB
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const cards = [
  { prompt: '2 + 2', answer: '4' },
  { prompt: '3 + 3', answer: '6' },
]

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cr-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/community-reports')
  I = await import('../src/repos/community-items')
  const { communityItems, communityReviews, communityCopies, communityReports } =
    await import('../src/schema')
  db.delete(communityReports).run()
  db.delete(communityCopies).run()
  db.delete(communityReviews).run()
  db.delete(communityItems).run()
  I.shareItem(
    {
      id: 'i1',
      author: 'ann',
      kind: 'deck',
      language: 'en',
      rightsConfirmed: true,
      cards,
    },
    NOW,
    db,
  )
  I.reviewItem({ id: 'i1', reviewer: 'lea', decision: 'list', reason: 'other' }, NOW, db)
})

describe('filing', () => {
  it('updates the first report instead of adding another', () => {
    const first = R.fileReport({ itemId: 'i1', reporter: 'sam', reason: 'spam' }, NOW, db)
    expect(first.ok && first.updated).toBe(false)
    const again = R.fileReport({ itemId: 'i1', reporter: 'sam', reason: 'offensive' }, NOW + 1, db)
    expect(again.ok && again.updated).toBe(true)
    expect(again.ok && again.openCount).toBe(1)
    expect(R.reportsForItem('i1', 'reviewer', db)).toHaveLength(1)
  })

  it('refuses other without a line and an unknown reason', () => {
    expect(R.fileReport({ itemId: 'i1', reporter: 'sam', reason: 'other' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'note_required' },
    })
    expect(R.fileReport({ itemId: 'i1', reporter: 'sam', reason: 'vibes' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'bad_reason' },
    })
  })
})

describe('hiding', () => {
  it('hides the item from search at three open reports and tells the author it is under review', () => {
    R.fileReport({ itemId: 'i1', reporter: 'sam', reason: 'spam' }, NOW, db)
    R.fileReport({ itemId: 'i1', reporter: 'kim', reason: 'spam' }, NOW, db)
    const third = R.fileReport({ itemId: 'i1', reporter: 'jo', reason: 'wrong_answers' }, NOW, db)
    expect(third.ok && third.hidden).toBe(true)
    expect(third.ok && third.authorNotice).toBe('under_review')
    expect(I.listedItems('en', db)).toEqual([])
    expect(I.itemFor('i1', db)!.state).toBe('listed')
  })
})

describe('identity', () => {
  it('shows the reporter to a reviewer and never to the author', () => {
    R.fileReport({ itemId: 'i1', reporter: 'sam', reason: 'spam' }, NOW, db)
    expect(R.reportsForItem('i1', 'reviewer', db)[0]!.reporter).toBe('sam')
    expect(R.reportsForItem('i1', 'author', db)[0]!.reporter).toBeNull()
  })
})

describe('closing', () => {
  it('closes a report as unfounded and refuses a second close', () => {
    const made = R.fileReport({ itemId: 'i1', reporter: 'sam', reason: 'spam' }, NOW, db)
    const id = made.ok ? made.report.id : ''
    expect(R.closeReport({ id, reviewer: 'lea', outcome: 'unfounded' }, NOW, db).ok).toBe(true)
    expect(R.closeReport({ id, reviewer: 'lea', outcome: 'upheld' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'already_closed' },
    })
    expect(I.listedItems('en', db).map((i) => i.id)).toEqual(['i1'])
  })

  it('pauses reporting after ten unfounded reports in the window', () => {
    for (let i = 0; i < 10; i++) {
      const made = R.fileReport({ itemId: 'i1', reporter: 'sam', reason: 'spam' }, NOW + i, db)
      const id = made.ok ? made.report.id : ''
      R.closeReport({ id, reviewer: 'lea', outcome: 'unfounded' }, NOW, db)
    }
    expect(R.recentUnfounded('sam', NOW, db)).toBe(10)
    expect(R.fileReport({ itemId: 'i1', reporter: 'sam', reason: 'spam' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'too_many_unfounded', limit: 10, windowDays: 30 },
    })
  })
})
