/**
 * Account deletion over a real database (spec 22.17, REL-1901 to REL-1908).
 *
 * The core tests prove the rules with an in-memory store; this one proves the SQL: the counts the
 * screen states come from the tables, the run removes the account's rows and nobody else's, an
 * anonymised row keeps its place with the identifier replaced, the audit row is written, the run
 * record carries no identifier, a second pass does nothing, and a paused account keeps everything.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  accountRef,
  bookmarks,
  currentDeletionPause,
  currentDeletionRequest,
  deletionAuditFor,
  deletionCountsFor,
  fileDeletionRequest,
  guildMembers,
  guilds,
  initDb,
  listDeletionRuns,
  reviewVotes,
  runDueDeletions,
  setDb,
  cancelDeletionRequest,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-deletion-')), 'd.db') })
  setDb(db)
})

let seq = 0
function bookmark(userId: string) {
  seq += 1
  db.insert(bookmarks)
    .values({
      id: `bm-${seq}`,
      workspaceId: 'ws-1',
      userId,
      kind: 'page',
      target: `page-${seq}`,
      title: `Bookmark ${seq}`,
      sortKey: `000${seq}`,
    })
    .run()
}

describe('REL-1901 and REL-1902 the request states the real counts', () => {
  it('counts what the account holds, table by table', () => {
    bookmark('u-count')
    bookmark('u-count')
    bookmark('u-other')
    db.insert(reviewVotes).values({ reviewId: 'rv-1', userId: 'u-count', vote: 'approve' }).run()

    const counts = deletionCountsFor('u-count', { db })
    expect(counts.bookmarks).toBe(2)
    expect(counts.review_votes).toBe(1)
    // The other account's row is not counted, and neither is the table it lives in for them.
    expect(deletionCountsFor('u-other', { db }).bookmarks).toBe(1)
  })

  it('files a request with the date at the end of the grace period', () => {
    const filed = fileDeletionRequest(
      {
        accountId: 'u-count',
        authenticated: true,
        scope: 'account',
        requestedAt: '2026-12-01T00:00:00.000Z',
      },
      { db },
    )
    expect(filed.ok).toBe(true)
    if (!filed.ok) return
    expect(filed.request.scheduledFor).toBe('2026-12-31T00:00:00.000Z')
    expect(filed.request.state).toBe('scheduled')
  })

  it('refuses a second request while one is open', () => {
    const second = fileDeletionRequest(
      {
        accountId: 'u-count',
        authenticated: true,
        scope: 'account',
        requestedAt: '2026-12-02T00:00:00.000Z',
      },
      { db },
    )
    expect(second.ok).toBe(false)
    if (second.ok) return
    expect(second.reason).toBe('request-already-open')
  })

  it('cancels with nothing deleted, and allows a new request afterwards', () => {
    const open = currentDeletionRequest('u-count', { db })!
    const cancelled = cancelDeletionRequest(
      { id: open.id, accountId: 'u-count', at: '2026-12-05T00:00:00.000Z' },
      { db },
    )
    expect(cancelled.ok).toBe(true)
    expect(cancelled.cancelled?.state).toBe('cancelled')
    // Rule 3 and 4 of REL-1903: nothing was deleted while the request was open.
    expect(deletionCountsFor('u-count', { db }).bookmarks).toBe(2)

    const again = fileDeletionRequest(
      {
        accountId: 'u-count',
        authenticated: true,
        scope: 'account',
        requestedAt: '2026-12-06T00:00:00.000Z',
      },
      { db },
    )
    expect(again.ok).toBe(true)
    if (!again.ok) return
    expect(again.request.scheduledFor).toBe('2027-01-05T00:00:00.000Z')
  })
})

describe('REL-1905 the run', () => {
  it('does nothing before the date', () => {
    const summary = runDueDeletions({ now: '2026-12-20T00:00:00.000Z' }, { db })
    expect(summary.completed).toBe(0)
    expect(deletionCountsFor('u-count', { db }).bookmarks).toBe(2)
  })

  it('removes this account rows, keeps the anonymised ones, and leaves another account alone', () => {
    const summary = runDueDeletions({ now: '2027-01-06T00:00:00.000Z' }, { db })
    expect(summary.completed).toBe(1)
    expect(summary.failed).toBe(0)

    expect(deletionCountsFor('u-count', { db }).bookmarks).toBe(0)
    expect(deletionCountsFor('u-other', { db }).bookmarks).toBe(1)

    // Rule 3 of REL-1902: the vote stays, with the identifier replaced.
    const votes = db
      .select()
      .from(reviewVotes)
      .all()
      .filter((row) => row.reviewId === 'rv-1')
    expect(votes).toHaveLength(1)
    expect(votes[0]!.userId).toBe(accountRef('u-count'))
    expect(votes[0]!.userId).not.toContain('u-count')
  })

  it('writes an audit row a restore can find, and a run record with no identifier', () => {
    const audit = deletionAuditFor('u-count', { db })
    expect(audit).not.toBeNull()
    expect(audit!.countsJson.bookmarks).toBe(2)
    expect(JSON.stringify(audit)).not.toContain('u-count')

    const runs = listDeletionRuns({ db })
    expect(runs.length).toBeGreaterThan(0)
    expect(JSON.stringify(runs)).not.toContain('u-count')
    const columns = db.$client.prepare('PRAGMA table_info(deletion_runs)').all() as {
      name: string
    }[]
    expect(columns.map((column) => column.name)).not.toContain('account_id')
  })

  it('closes the whole-account request, so a second pass does nothing', () => {
    expect(currentDeletionRequest('u-count', { db })).toBeNull()
    const second = runDueDeletions({ now: '2027-01-07T00:00:00.000Z' }, { db })
    expect(second.completed).toBe(0)
  })
})

describe('REL-1908 a paused account keeps everything', () => {
  it('raises a pause for a led group with members and no officer, and deletes nothing', () => {
    const guildId = db
      .insert(guilds)
      .values({ name: 'Deletion guild', tag: 'DEL', description: null })
      .returning({ id: guilds.id })
      .get()!.id
    db.insert(guildMembers).values({ guildId, alias: 'u-leader', role: 'leader' }).run()
    db.insert(guildMembers).values({ guildId, alias: 'member-1', role: 'member' }).run()
    bookmark('u-leader')

    const filed = fileDeletionRequest(
      {
        accountId: 'u-leader',
        authenticated: true,
        scope: 'account',
        requestedAt: '2026-12-01T00:00:00.000Z',
      },
      { db },
    )
    expect(filed.ok).toBe(true)

    const summary = runDueDeletions(
      { now: '2027-01-06T00:00:00.000Z', aliasFor: () => 'u-leader' },
      { db },
    )
    expect(summary.paused).toBe(1)
    expect(summary.completed).toBe(0)
    expect(deletionCountsFor('u-leader', { db }).bookmarks).toBe(1)

    const request = currentDeletionRequest('u-leader', { db })
    expect(request?.state).toBe('paused')
    const pause = currentDeletionPause(request!.id, { db })
    expect(pause?.reason).toBe('group-with-members-no-coleader')
    expect(pause?.resolveAfter).toBe('2027-01-20T00:00:00.000Z')
  })
})
