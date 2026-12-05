/** Migration 527 and the approval repo (spec 09 COL-038). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  dropReviewer,
  getReviewRule,
  initDb,
  listReviewApprovals,
  recordReviewApproval,
  reviewApprovalStatus,
  saveReviewRule,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: LearningHubDB
let pageId: string

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'appr-')), 'db.sqlite') })
  setDb(db)
  const workspaceId = createPageWorkspace('Approvals', db).id
  pageId = createStoredPage({ workspaceId, title: 'Plan', markdown: 'Draft' }, db).id
})

const rule = (over: { requiredApprovals?: number; reviewerIds?: string[] } = {}) =>
  saveReviewRule(
    {
      id: 'rule-1',
      pageId,
      requiredApprovals: over.requiredApprovals ?? 1,
      reviewerIds: over.reviewerIds ?? ['nour', 'sam'],
      createdBy: 'me',
    },
    { db, now: 1_000 },
  )

describe('527 review approvals', () => {
  it('is registered once and in numeric order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 527)).toHaveLength(1)
  })

  it('saves one rule per page and replaces it on a second save', () => {
    const first = rule()
    expect(first.reviewerIds).toEqual(['nour', 'sam'])
    const second = rule({ requiredApprovals: 2, reviewerIds: ['nour'] })
    expect(second.id).toBe(first.id)
    expect(getReviewRule(pageId, { db })).toMatchObject({
      requiredApprovals: 2,
      reviewerIds: ['nour'],
    })
  })

  it('records an approval, satisfies the rule, and invalidates it when the page moves on', () => {
    rule()
    const recorded = recordReviewApproval(
      {
        id: 'a1',
        pageId,
        versionHash: 'v1',
        reviewerId: 'nour',
        authorId: 'me',
        decision: 'approved',
      },
      { db, now: 2_000 },
    )
    expect(recorded.ok).toBe(true)
    if (recorded.ok)
      expect(recorded.status).toMatchObject({ satisfied: true, blocksPublish: false })
    expect(reviewApprovalStatus({ pageId, currentHash: 'v2' }, { db })).toMatchObject({
      satisfied: false,
      changedSinceApproval: true,
      blocksPublish: true,
    })
  })

  it('refuses a stranger, the author without self approval, and a rejection with no comment', () => {
    rule()
    const base = {
      id: 'a1',
      pageId,
      versionHash: 'v1',
      authorId: 'me',
      decision: 'approved' as const,
    }
    expect(recordReviewApproval({ ...base, reviewerId: 'stranger' }, { db })).toEqual({
      ok: false,
      key: 'approvals.not-reviewer',
    })
    expect(recordReviewApproval({ ...base, reviewerId: 'me' }, { db })).toEqual({
      ok: false,
      key: 'approvals.not-reviewer',
    })
    // The author is only refused for self approval when the rule names them.
    rule({ reviewerIds: ['nour', 'me'] })
    expect(recordReviewApproval({ ...base, reviewerId: 'me' }, { db })).toEqual({
      ok: false,
      key: 'approvals.self',
    })
    expect(
      recordReviewApproval(
        { ...base, reviewerId: 'nour', decision: 'rejected', comment: '   ' },
        { db },
      ),
    ).toEqual({ ok: false, key: 'approvals.comment' })
    expect(listReviewApprovals(pageId, { db })).toHaveLength(0)
  })

  it('lets one reviewer change their mind without counting twice', () => {
    rule({ requiredApprovals: 2 })
    const base = { pageId, versionHash: 'v1', reviewerId: 'nour', authorId: 'me' as const }
    recordReviewApproval({ ...base, id: 'a1', decision: 'approved' }, { db, now: 2_000 })
    const rejected = recordReviewApproval(
      { ...base, id: 'a2', decision: 'rejected', comment: 'Not yet' },
      { db, now: 3_000 },
    )
    expect(rejected.ok).toBe(true)
    if (rejected.ok)
      expect(rejected.status).toMatchObject({
        approved: [],
        rejected: [{ reviewerId: 'nour', comment: 'Not yet' }],
      })
    expect(listReviewApprovals(pageId, { db })).toHaveLength(1)
  })

  it('recomputes the rule when a reviewer loses access', () => {
    rule({ requiredApprovals: 2 })
    const dropped = dropReviewer({ pageId, reviewerId: 'sam' }, { db })
    expect(dropped?.rule.reviewerIds).toEqual(['nour'])
    expect(dropped?.rule.requiredApprovals).toBe(1)
    expect(dropReviewer({ pageId, reviewerId: 'stranger' }, { db })).toBeNull()
  })
})
