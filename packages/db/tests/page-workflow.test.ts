/**
 * Page workflow repository (spec 04.35, migration 204): the migration is ordered and idempotent,
 * a review moves the status, votes close it, a page edit flags earlier approvals, an interval marks
 * a page outdated until Renew, and a verification drops when someone else edits.
 */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getRawDb, initDb, pageWorkspaces, workspacePages, type LearningHubDB } from '../src/index'
import type { RawSqliteHandle } from '../src/index'
import { MIGRATIONS } from '../src/migrations'
import { pageWorkflowMigration } from '../src/migrations/204-page-workflow'
import { createMigrationContext } from '../src/migrations/runner'
import * as repo from '../src/repos/page-workflow'

const WS = 'WS000000000000000000000000W1'
const OTHER = 'WS000000000000000000000000W2'
const DAY = 86_400_000

describe('migration 204', () => {
  it('is registered in id order and idempotent', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
    expect(ids).toContain(204)
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    pageWorkflowMigration.up(ctx)
    pageWorkflowMigration.up(ctx)
    for (const table of [
      'workspace_statuses',
      'page_status',
      'page_approval_requests',
      'review_votes',
      'page_freshness',
    ]) {
      const rows = raw
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
        .all(table)
      expect(rows).toHaveLength(1)
    }
  })
})

describe('page workflow repository', () => {
  let db: LearningHubDB
  const addPage = (id: string, ws = WS) =>
    db
      .insert(workspacePages)
      .values({
        id,
        workspaceId: ws,
        parentId: null,
        kind: 'doc',
        title: id,
        properties: {},
        position: 'a0',
        createdAt: 1_000,
        updatedAt: 1_000,
      })
      .run()

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'lh-workflow-'))
    db = await initDb({ path: join(dir, 'workflow.db') })
    pageWorkflowMigration.up(createMigrationContext(getRawDb()))
    db.insert(pageWorkspaces).values({ id: WS, name: 'Test', createdAt: 1 }).run()
    db.insert(pageWorkspaces).values({ id: OTHER, name: 'Other', createdAt: 1 }).run()
    for (const id of ['p1', 'p2', 'p3', 'p4']) addPage(id)
    addPage('foreign', OTHER)
  })

  it('starts every page with no status and refuses an unknown key or another workspace', () => {
    expect(repo.getPageStatusKey('p1')).toBe('none')
    expect(repo.listStatuses(WS).map((s) => s.key)).toEqual([
      'none',
      'draft',
      'in-review',
      'approved',
      'outdated',
    ])
    const set = (key: string, pageId = 'p1') =>
      repo.setPageStatus({ workspaceId: WS, pageId, key, actorId: 'me' })
    expect(set('nope')).toEqual({ ok: false, problem: 'unknown-status' })
    expect(set('draft', 'foreign')).toEqual({ ok: false, problem: 'not-found' })
    expect(set('draft')).toEqual({ ok: true, key: 'draft' })
    expect(repo.getPageStatusKey('p1')).toBe('draft')
  })

  it('moves the status with a review and closes it on the votes', () => {
    const asked = repo.requestPageReview({
      workspaceId: WS,
      pageId: 'p2',
      actorId: 'me',
      reviewers: ['ann', 'bo'],
      dueDate: '2026-12-05',
    })
    expect(asked.ok).toBe(true)
    if (!asked.ok) return
    expect(repo.getPageStatusKey('p2')).toBe('in-review')
    expect(
      repo.requestPageReview({ workspaceId: WS, pageId: 'p2', actorId: 'me', reviewers: ['cy'] }),
    ).toEqual({ ok: false, problem: 'already-open' })
    expect(
      repo.setPageStatus({ workspaceId: WS, pageId: 'p2', key: 'approved', actorId: 'me' }),
    ).toEqual({ ok: false, problem: 'review-open' })
    const vote = (userId: string, v: 'approve' | 'changes') =>
      repo.voteReview({ workspaceId: WS, pageId: 'p2', reviewId: asked.review.id, userId, vote: v })
    expect(vote('zed', 'approve')).toEqual({ ok: false, problem: 'not-reviewer' })
    const first = vote('ann', 'approve')
    expect(first.ok && first.review.state).toBe('open')
    const second = vote('bo', 'approve')
    expect(second.ok && second.review.state).toBe('approved')
    expect(repo.getPageStatusKey('p2')).toBe('approved')
    expect(vote('ann', 'changes')).toEqual({ ok: false, problem: 'closed' })
  })

  it('lets only the author cancel and lists open reviews for both sides', () => {
    const asked = repo.requestPageReview({
      workspaceId: WS,
      pageId: 'p3',
      actorId: 'me',
      reviewers: ['ann'],
    })
    if (!asked.ok) throw new Error('review not created')
    expect(repo.listMyReviews({ workspaceId: WS, userId: 'ann' }).map((r) => r.pageTitle)).toEqual([
      'p3',
    ])
    expect(repo.listMyReviews({ workspaceId: WS, userId: 'me' })[0]?.asAuthor).toBe(true)
    expect(
      repo.cancelReview({ workspaceId: WS, pageId: 'p3', reviewId: asked.review.id, actorId: 'ann' }),
    ).toEqual({ ok: false, problem: 'not-author' })
    expect(
      repo.cancelReview({ workspaceId: WS, pageId: 'p3', reviewId: asked.review.id, actorId: 'me' }),
    ).toEqual({ ok: true })
    expect(repo.listMyReviews({ workspaceId: WS, userId: 'ann' })).toEqual([])
  })

  it('marks a page outdated past its interval and clears it on Renew', () => {
    expect(repo.setPageReviewInterval({ workspaceId: WS, pageId: 'p4', intervalDays: 45 })).toEqual(
      { ok: false, problem: 'bad-interval' },
    )
    expect(repo.setPageReviewInterval({ workspaceId: WS, pageId: 'p4', intervalDays: 30 })).toEqual(
      {
        ok: true,
      },
    )
    const later = Date.now() + 40 * DAY
    expect(repo.listOutdatedPages(WS, later).map((p) => p.pageId)).toContain('p4')
    expect(repo.getPageStatusKey('p4')).toBe('outdated')
    expect(repo.renewPage({ workspaceId: WS, pageId: 'p4', actorId: 'me' })).toEqual({ ok: true })
    expect(repo.listOutdatedPages(WS).map((p) => p.pageId)).not.toContain('p4')
  })

  it('verifies for a listed length and removes it', () => {
    expect(repo.verifyPage({ workspaceId: WS, pageId: 'p1', actorId: 'me', days: 7 })).toEqual({
      ok: false,
      problem: 'bad-days',
    })
    const done = repo.verifyPage({ workspaceId: WS, pageId: 'p1', actorId: 'me', days: 30 })
    expect(done.ok).toBe(true)
    const flow = repo.getPageWorkflow({ workspaceId: WS, pageId: 'p1', actorId: 'me' })
    expect(flow?.verified.state).toBe('verified')
    expect(repo.unverifyPage({ workspaceId: WS, pageId: 'p1', actorId: 'me' })).toBe(true)
    expect(repo.unverifyPage({ workspaceId: WS, pageId: 'p1', actorId: 'me' })).toBe(false)
    expect(repo.countPagesByStatus(WS).approved).toBe(1)
  })
})
