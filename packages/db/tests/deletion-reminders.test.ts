/**
 * The one reminder, over a real database (spec 22.17, REL-1903 rule 6).
 *
 * The rule is in core (`remindersDue`); this proves the claim: a request whose reminder is due is
 * returned once and never again, a request that is still days out is not returned, and a cancelled
 * request is never returned. The claim is what stops two sweeping hosts from sending the same
 * reminder twice.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  bookmarks,
  cancelDeletionRequest,
  currentDeletionRequest,
  deletionRemindersDue,
  fileDeletionRequest,
  initDb,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-delrem-')), 'r.db') })
  setDb(db)
})

let seq = 0
/** A request is only filed for an account that holds something, so each one gets a bookmark. */
function holds(accountId: string) {
  seq += 1
  db.insert(bookmarks)
    .values({
      id: `bm-${seq}`,
      workspaceId: 'ws-1',
      userId: accountId,
      kind: 'page',
      target: `page-${seq}`,
      title: `Bookmark ${seq}`,
      sortKey: `000${seq}`,
    })
    .run()
}

const file = (accountId: string, requestedAt: string) =>
  fileDeletionRequest({ accountId, authenticated: true, scope: 'account', requestedAt }, { db })

describe('the deletion reminder', () => {
  it('returns a request once its three-day window opens, and never twice', () => {
    holds('u-remind')
    const filed = file('u-remind', '2026-12-01T00:00:00.000Z')
    expect(filed.ok).toBe(true)
    if (!filed.ok) return
    expect(filed.request.scheduledFor).toBe('2026-12-31T00:00:00.000Z')

    const early = deletionRemindersDue({ now: '2026-12-20T00:00:00.000Z' }, { db })
    expect(early.map((row) => row.id)).not.toContain(filed.request.id)

    const due = deletionRemindersDue({ now: '2026-12-29T00:00:00.000Z' }, { db })
    expect(due.map((row) => row.id)).toContain(filed.request.id)
    expect(due.find((row) => row.id === filed.request.id)?.scheduledFor).toBe(
      '2026-12-31T00:00:00.000Z',
    )

    const again = deletionRemindersDue({ now: '2026-12-29T01:00:00.000Z' }, { db })
    expect(again.map((row) => row.id)).not.toContain(filed.request.id)
    expect(currentDeletionRequest('u-remind', { db })?.remindersSent).toBe(1)
  })

  it('never returns a cancelled request', () => {
    holds('u-remind-cancel')
    const filed = file('u-remind-cancel', '2026-12-01T00:00:00.000Z')
    expect(filed.ok).toBe(true)
    if (!filed.ok) return
    const cancelled = cancelDeletionRequest(
      { id: filed.request.id, accountId: 'u-remind-cancel', at: '2026-12-02T00:00:00.000Z' },
      { db },
    )
    expect(cancelled.ok).toBe(true)
    const due = deletionRemindersDue({ now: '2026-12-30T00:00:00.000Z' }, { db })
    expect(due.map((row) => row.id)).not.toContain(filed.request.id)
  })

  it('puts the claim back when a reminder did not land, so the next sweep sends it', () => {
    holds('u-remind-release')
    const filed = file('u-remind-release', '2026-12-01T00:00:00.000Z')
    expect(filed.ok).toBe(true)
    if (!filed.ok) return

    const first = deletionRemindersDue({ now: '2026-12-29T00:00:00.000Z' }, { db })
    const claimed = first.find((row) => row.id === filed.request.id)
    expect(claimed).toBeDefined()
    claimed?.release()

    const again = deletionRemindersDue({ now: '2026-12-29T02:00:00.000Z' }, { db })
    expect(again.map((row) => row.id)).toContain(filed.request.id)
  })

  it('returns nothing at all when no request is in its window', () => {
    expect(deletionRemindersDue({ now: '2027-06-01T00:00:00.000Z' }, { db })).toEqual([])
  })
})
