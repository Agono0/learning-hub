/**
 * Card reports on a share channel (spec 10.108 RCE-001): filing, the publisher's queue grouping,
 * closing on an update, dismissal, the per-subscriber rate limit and what a subscriber may see.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  cardReports,
  closeCardReportsOnUpdate,
  dismissCardReport,
  fileCardReport,
  initDb,
  listCardReports,
  publisherQueueForChannel,
  REPORT_RATE_LIMIT,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lh-card-reports-'))
  db = await initDb({ path: join(dir, 'test.db') })
})

beforeEach(() => {
  db.delete(cardReports).run()
})

const NOW = '2026-12-02T09:00:00Z'

const file = (over: Record<string, unknown> = {}) => {
  const result = fileCardReport(
    {
      channelId: 'ch-1',
      sourceKey: 'deck/card-7',
      reporterUserId: 'user-a',
      kind: 'typo',
      now: NOW,
      ...over,
    },
    { database: db },
  )
  if (!result.ok) throw new Error(result.error)
  return result.report
}

describe('filing', () => {
  it('stores the report and reads it back', () => {
    const report = file()
    const rows = listCardReports('ch-1', { database: db })
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ id: report.id, state: 'open', kind: 'typo', note: null })
  })

  it('refuses an unknown kind', () => {
    const result = fileCardReport(
      { channelId: 'ch-1', sourceKey: 's', reporterUserId: 'u', kind: 'rant', now: NOW },
      { database: db },
    )
    expect(result.ok).toBe(false)
  })

  it('stops a subscriber at the rate limit', () => {
    for (let i = 0; i < REPORT_RATE_LIMIT; i += 1) file({ id: `r${i}` })
    const blocked = fileCardReport(
      {
        channelId: 'ch-1',
        sourceKey: 'deck/card-7',
        reporterUserId: 'user-a',
        kind: 'typo',
        now: NOW,
      },
      { database: db },
    )
    expect(blocked).toEqual({
      ok: false,
      error: 'too many reports on this deck; try again tomorrow',
    })
  })

  it('counts the limit per subscriber, not per deck', () => {
    for (let i = 0; i < REPORT_RATE_LIMIT; i += 1) file({ id: `r${i}`, reporterUserId: 'noisy' })
    expect(() => file({ id: 'quiet-one', reporterUserId: 'quiet' })).not.toThrow()
  })
})

describe('the publisher queue', () => {
  it('groups by card and hides the reporter', () => {
    file({ id: 'a', reporterUserId: 'u1' })
    file({ id: 'b', reporterUserId: 'u2' })
    file({ id: 'c', reporterUserId: 'u3', sourceKey: 'deck/card-9' })
    const queue = publisherQueueForChannel('ch-1', { database: db }).groups
    expect(queue.map((g) => [g.sourceKey, g.count])).toEqual([
      ['deck/card-7', 2],
      ['deck/card-9', 1],
    ])
    for (const group of queue)
      for (const report of group.reports) expect('reporterUserId' in report).toBe(false)
  })
})

describe('closing and dismissing', () => {
  it('closes the reports a channel update carried, and only those', () => {
    file({ id: 'a' })
    file({ id: 'b', sourceKey: 'deck/card-8' })
    const closed = closeCardReportsOnUpdate('ch-1', ['deck/card-7'], NOW, { database: db })
    expect(closed).toBe(1)
    const rows = listCardReports('ch-1', { database: db })
    expect(rows.find((r) => r.id === 'a')?.state).toBe('closedByUpdate')
    expect(rows.find((r) => r.id === 'b')?.state).toBe('open')
  })

  it('dismisses once and reports whether it changed anything', () => {
    const report = file({ id: 'a' })
    expect(dismissCardReport(report.id, NOW, { database: db })).toBe(true)
    expect(dismissCardReport(report.id, NOW, { database: db })).toBe(false)
    expect(publisherQueueForChannel('ch-1', { database: db }).groups).toEqual([])
  })
})
