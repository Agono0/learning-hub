/** Migration 473 and the review requests repository (spec 09 COL-036). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  answerReview,
  createReviewRequest,
  getReviewRequest,
  initDb,
  listReviewRequests,
  openReviewCount,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: LearningHubDB
let pageId: string

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'rev-')), 'db.sqlite') })
  setDb(db)
  const workspaceId = createPageWorkspace('Reviews', db).id
  pageId = createStoredPage({ workspaceId, title: 'Plans', markdown: '' }, db).id
})

const make = (over: Partial<Parameters<typeof createReviewRequest>[0]> = {}) =>
  createReviewRequest(
    {
      id: over.id ?? 'r1',
      targetKind: 'comment',
      targetId: 'c1',
      pageId,
      assigneeId: 'nour',
      assignerId: 'me',
      ...over,
    },
    { db, now: 1_000 },
  )

describe('473 review requests', () => {
  it('is registered once, in numeric order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 473)).toHaveLength(1)
  })

  it('creates a request and refuses naming yourself', () => {
    const made = make()
    expect(made.ok).toBe(true)
    if (made.ok) expect(made.request.state).toBe('requested')
    expect(make({ id: 'r2', assigneeId: 'me' })).toEqual({
      ok: false,
      key: 'reviews.assignee.self',
    })
  })

  it('answers a request through the rules and records the decline reason', () => {
    make()
    const accepted = answerReview(
      { id: 'r1', actorId: 'nour', action: 'accept' },
      { db, now: 2_000 },
    )
    expect(accepted).toMatchObject({ ok: true, request: { state: 'accepted' } })
    const declined = answerReview(
      { id: 'r1', actorId: 'nour', action: 'decline', reason: 'no-time' },
      { db, now: 3_000 },
    )
    expect(declined).toMatchObject({
      ok: true,
      request: { state: 'declined', declineReason: 'no-time' },
    })
    expect(getReviewRequest('r1', { db })!.declineReason).toBe('no-time')
    // A declined request is closed: it cannot be completed afterwards.
    expect(answerReview({ id: 'r1', actorId: 'nour', action: 'complete' }, { db })).toEqual({
      ok: false,
      key: 'reviews.state',
    })
  })

  it('refuses the wrong actor and counts open requests per page', () => {
    make()
    make({ id: 'r2', targetId: 'c2' })
    expect(answerReview({ id: 'r1', actorId: 'me', action: 'accept' }, { db })).toEqual({
      ok: false,
      key: 'reviews.forbidden',
    })
    expect(openReviewCount(pageId, { db })).toBe(2)
    answerReview({ id: 'r1', actorId: 'nour', action: 'complete' }, { db })
    expect(openReviewCount(pageId, { db })).toBe(1)
    expect(listReviewRequests({ assigneeId: 'nour', openOnly: true }, { db })).toHaveLength(1)
  })
})
