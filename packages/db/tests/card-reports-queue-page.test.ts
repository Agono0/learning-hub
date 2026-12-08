/**
 * The publisher's report queue is one page of cards plus the channel's real totals (perf audit #3159,
 * row 4). These tests hold the page to what it promises: the open filter is in SQL, the order is the
 * database's and stable, `limit`/`offset` page the cards rather than the reports so one card is never
 * split across two pages, and `total`/`reportTotal` count the whole channel, not the page.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  cardReports,
  countCardReports,
  initDb,
  listCardReports,
  publisherQueueForChannel,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const CHANNEL = 'chan-page'

beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lh-report-page-'))
  db = await initDb({ path: join(dir, 'test.db') })
})

beforeEach(() => {
  db.delete(cardReports).run()
})

const report = (id: string, createdAt: string, over: Record<string, unknown> = {}) => ({
  id,
  channelId: CHANNEL,
  sourceKey: 'card-a',
  reporterUserId: 'reader-1',
  kind: 'typo',
  note: null,
  state: 'open',
  createdAt,
  resolvedAt: null,
  ...over,
})

describe('listCardReports', () => {
  beforeEach(() => {
    db.insert(cardReports)
      .values([
        report('r1', '2026-12-01T09:00:00.000Z'),
        report('r2', '2026-12-02T09:00:00.000Z'),
        report('r3', '2026-12-03T09:00:00.000Z'),
        report('r4', '2026-12-04T09:00:00.000Z', {
          sourceKey: 'card-b',
          state: 'closedByUpdate',
          resolvedAt: '2026-12-04T10:00:00.000Z',
        }),
        report('r5', '2026-12-05T09:00:00.000Z', {
          sourceKey: 'card-b',
          state: 'dismissed',
          resolvedAt: '2026-12-05T10:00:00.000Z',
        }),
      ])
      .run()
  })

  it('keeps every state when no state is named, newest first', () => {
    expect(listCardReports(CHANNEL, { database: db }).map((row) => row.id)).toEqual([
      'r5',
      'r4',
      'r3',
      'r2',
      'r1',
    ])
  })

  it('filters by state in the query', () => {
    expect(listCardReports(CHANNEL, { database: db, state: 'open' }).map((row) => row.id)).toEqual([
      'r3',
      'r2',
      'r1',
    ])
  })

  it('pages the reports, newest first, without repeating or dropping one', () => {
    const first = listCardReports(CHANNEL, { database: db, state: 'open', limit: 2 })
    const second = listCardReports(CHANNEL, {
      database: db,
      state: 'open',
      limit: 2,
      offset: 2,
    })
    expect(first.map((row) => row.id)).toEqual(['r3', 'r2'])
    expect(second.map((row) => row.id)).toEqual(['r1'])
  })

  it('counts the same filter the list applies', () => {
    expect(countCardReports(CHANNEL, { database: db, state: 'open' })).toBe(3)
    expect(countCardReports(CHANNEL, { database: db })).toBe(5)
    expect(countCardReports('another-channel', { database: db, state: 'open' })).toBe(0)
  })
})

describe('publisherQueueForChannel', () => {
  beforeEach(() => {
    db.insert(cardReports)
      .values([
        // One card reported three times: forty people flagging one wrong answer is one problem.
        report('a1', '2026-12-01T09:00:00.000Z'),
        report('a2', '2026-12-02T09:00:00.000Z'),
        report('a3', '2026-12-03T09:00:00.000Z'),
        report('b1', '2026-12-04T09:00:00.000Z', { sourceKey: 'card-b' }),
        report('c1', '2026-12-05T09:00:00.000Z', {
          sourceKey: 'card-c',
          state: 'dismissed',
          resolvedAt: '2026-12-05T10:00:00.000Z',
        }),
      ])
      .run()
  })

  it('groups by card, busiest first, and counts the channel rather than the page', () => {
    const page = publisherQueueForChannel(CHANNEL, { database: db })
    expect(page.groups.map((group) => [group.sourceKey, group.count])).toEqual([
      ['card-a', 3],
      ['card-b', 1],
    ])
    expect(page.total).toBe(2)
    expect(page.reportTotal).toBe(4)
    expect(page.limit).toBe(100)
    expect(page.offset).toBe(0)
  })

  it('pages the cards, so a card is never split across two pages', () => {
    const first = publisherQueueForChannel(CHANNEL, { database: db, limit: 1 })
    expect(first.groups).toHaveLength(1)
    // All three of card-a's reports, even though the page is one card.
    expect(first.groups[0]).toMatchObject({ sourceKey: 'card-a', count: 3 })
    expect(first.groups[0].reports.map((row) => row.id)).toEqual(['a1', 'a2', 'a3'])
    expect(first.total).toBe(2)
    expect(first.reportTotal).toBe(4)

    const second = publisherQueueForChannel(CHANNEL, { database: db, limit: 1, offset: 1 })
    expect(second.groups.map((group) => [group.sourceKey, group.count])).toEqual([['card-b', 1]])
    expect(second.offset).toBe(1)
    expect(second.total).toBe(2)
  })

  it('never puts a resolved report in the queue or in its counts', () => {
    const page = publisherQueueForChannel(CHANNEL, { database: db })
    const ids = page.groups.flatMap((group) => group.reports.map((row) => row.id))
    expect(ids).not.toContain('c1')
    expect(page.total).toBe(2)
    expect(page.reportTotal).toBe(4)
  })
})
