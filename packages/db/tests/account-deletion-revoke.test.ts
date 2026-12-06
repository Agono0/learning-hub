/**
 * Rows on someone else's object, revoked as part of a deletion (spec 22.17, REL-1904).
 *
 * `plan_share_invites` names a share and a handle, not a person, so the inventory cannot list it and
 * the registry has no line for it. The store takes the revocation from its caller and runs it first,
 * inside the account's transaction. Two things are proved here against a real database: the account's
 * own rows are still there when the revocation runs, so the share stops resolving before its owner's
 * rows go rather than a moment after; and the counts land in the run record, so a deletion that
 * revoked two shares says two.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  bookmarks,
  deletionCountsFor,
  fileDeletionRequest,
  initDb,
  listDeletionRuns,
  runDueDeletions,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-delrevoke-')), 'v.db') })
  setDb(db)
})

describe('a deletion that has to revoke something on another account', () => {
  it('removes only the deleted account announcement delivery and notification state', () => {
    const client = db.$client
    client.prepare('PRAGMA foreign_keys = OFF').run()
    try {
      for (const user of ['u-announcement-delete', 'u-announcement-keep']) {
        client
          .prepare(
            `INSERT INTO course_notification_levels (course_id, user_id, level, updated_at)
          VALUES (991, ?, 'all', 1)`,
          )
          .run(user)
        client
          .prepare(
            `INSERT INTO course_announcement_deliveries
          (announcement_id, user_id, send_no, decision, reason, push, decided_at)
          VALUES (991, ?, 1, 'deliver', 'allowed', 0, 1)`,
          )
          .run(user)
      }
    } finally {
      client.prepare('PRAGMA foreign_keys = ON').run()
    }
    const filed = fileDeletionRequest(
      {
        accountId: 'u-announcement-delete',
        authenticated: true,
        scope: 'account',
        requestedAt: '2026-12-01T00:00:00.000Z',
      },
      { db },
    )
    expect(filed.ok).toBe(true)
    const summary = runDueDeletions(
      { now: '2026-12-31T00:00:00.000Z', aliasFor: () => 'anon-announcement' },
      { db },
    )
    expect(summary.completed).toBe(1)
    for (const table of ['course_notification_levels', 'course_announcement_deliveries']) {
      expect(client.prepare(`SELECT user_id FROM ${table} ORDER BY user_id`).all()).toEqual([
        { user_id: 'u-announcement-keep' },
      ])
      expect(summary.counts[table]).toBe(1)
    }
  })

  it('revokes before the rows go, and says how much it revoked', () => {
    db.insert(bookmarks)
      .values({
        id: 'bm-revoke',
        workspaceId: 'ws-1',
        userId: 'u-revoke',
        kind: 'page',
        target: 'page-1',
        title: 'Bookmark',
        sortKey: '0001',
      })
      .run()
    const filed = fileDeletionRequest(
      {
        accountId: 'u-revoke',
        authenticated: true,
        scope: 'account',
        requestedAt: '2026-12-01T00:00:00.000Z',
      },
      { db },
    )
    expect(filed.ok).toBe(true)

    let rowsStillThereAtRevocation: number | null = null
    const summary = runDueDeletions(
      {
        now: '2026-12-31T00:00:00.000Z',
        aliasFor: () => 'anon-u-revoke',
        revokeAccount: (accountId) => {
          rowsStillThereAtRevocation = deletionCountsFor(accountId, { db }).bookmarks ?? 0
          return { sharesWithdrawn: 2, invitesVoided: 1 }
        },
      },
      { db },
    )

    expect(summary.completed).toBe(1)
    expect(rowsStillThereAtRevocation).toBe(1)
    expect(summary.counts.plan_shares_withdrawn).toBe(2)
    expect(summary.counts.plan_invites_voided).toBe(1)
    const run = listDeletionRuns({ db })[0]
    expect(run?.countsJson.plan_shares_withdrawn).toBe(2)
    expect(run?.countsJson.plan_invites_voided).toBe(1)
  })

  it('leaves the account intact when the revocation throws', () => {
    db.insert(bookmarks)
      .values({
        id: 'bm-revoke-fail',
        workspaceId: 'ws-1',
        userId: 'u-revoke-fail',
        kind: 'page',
        target: 'page-2',
        title: 'Bookmark',
        sortKey: '0002',
      })
      .run()
    const filed = fileDeletionRequest(
      {
        accountId: 'u-revoke-fail',
        authenticated: true,
        scope: 'account',
        requestedAt: '2026-12-01T00:00:00.000Z',
      },
      { db },
    )
    expect(filed.ok).toBe(true)

    const summary = runDueDeletions(
      {
        now: '2026-12-31T00:00:00.000Z',
        aliasFor: () => 'anon-u-revoke-fail',
        revokeAccount: () => {
          throw new Error('plan shares are unavailable')
        },
      },
      { db },
    )
    expect(summary.failed).toBe(1)
    expect(deletionCountsFor('u-revoke-fail', { db }).bookmarks).toBe(1)
  })
})
