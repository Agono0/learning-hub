/**
 * Peer review rounds (spec 09 COL-1070 to COL-1075) sit on main's review model: creating a round
 * writes one `review_requests` row per reviewer, and the reviewer's own progress moves that row -
 * a first draft accepts it, submitting completes it, withdrawing declines it, and cancelling the
 * round closes whatever is still open.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { initDb, listReviewRequests, setDb, type LearningHubDB } from '../src/index'
import {
  cancelPeerReviewRound,
  createPeerReviewRound,
  listPeerReviews,
  savePeerReviewDraft,
  submitPeerReview,
  withdrawPeerReview,
} from '../src/repos/peer-reviews'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: LearningHubDB
let pageId: string
let workspaceId: string

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'peer-rev-')), 'db.sqlite') })
  setDb(db)
  workspaceId = createPageWorkspace('Peer review', db).id
  pageId = createStoredPage({ workspaceId, title: 'Essay', markdown: '' }, db).id
})

const round = (reviewerIds = ['bob', 'cat']) =>
  createPeerReviewRound(
    {
      id: 'round-1',
      pageId,
      workspaceId,
      authorId: 'me',
      mode: 'named',
      rubric: [{ name: 'Clarity' }, { name: 'Evidence' }],
      reviewerIds,
    },
    { db, now: 1_000 },
  )

describe('peer review rounds on the review model', () => {
  it('gives every reviewer a review request in main inbox', () => {
    const created = round()
    expect(created.reviewers.map((row) => row.reviewerId)).toEqual(['bob', 'cat'])
    const inbox = listReviewRequests({ pageId }, { db })
    expect(inbox.map((row) => row.assigneeId).sort()).toEqual(['bob', 'cat'])
    expect(inbox.every((row) => row.state === 'requested')).toBe(true)
    expect(inbox.every((row) => row.assignerId === 'me')).toBe(true)
  })

  it('accepts on the first draft, declines on a withdrawn draft and completes on submit', () => {
    round()
    savePeerReviewDraft(
      { id: 'score-1', roundId: 'round-1', reviewerId: 'bob', scores: [{ index: 0, score: 3 }] },
      { db, now: 2_000 },
    )
    expect(listReviewRequests({ pageId, assigneeId: 'bob' }, { db })[0]!.state).toBe('accepted')

    withdrawPeerReview({ roundId: 'round-1', reviewerId: 'bob' }, { db, now: 3_000 })
    expect(listReviewRequests({ pageId, assigneeId: 'bob' }, { db })[0]!.state).toBe('declined')
    expect(listPeerReviews('round-1', { db })[0]!.status).toBe('withdrawn')

    savePeerReviewDraft(
      { id: 'score-2', roundId: 'round-1', reviewerId: 'cat', scores: [{ index: 0, score: 4 }] },
      { db, now: 4_000 },
    )
    submitPeerReview({ roundId: 'round-1', reviewerId: 'cat' }, { db, now: 5_000 })
    expect(listReviewRequests({ pageId, assigneeId: 'cat' }, { db })[0]!.state).toBe('done')
  })

  it('closes every open request when the author cancels the round', () => {
    round()
    cancelPeerReviewRound({ id: 'round-1', nowMs: 5_000 }, { db })
    const inbox = listReviewRequests({ pageId }, { db })
    expect(inbox.every((row) => row.state === 'declined')).toBe(true)
  })

  it('refuses a round that names the author as their own reviewer', () => {
    expect(() => round(['me'])).toThrow(/reviews\.assignee\.self/)
  })
})
