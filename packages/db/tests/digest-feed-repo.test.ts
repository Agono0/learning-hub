/** The digest feed and deliveries (spec 09 COL-039): who an event concerns, and once-only delivery. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  addThreadComment,
  createCommentThread,
  createPageWorkspace,
  createStoredPage,
  deliveredDigestKeys,
  initDb,
  listDigestEvents,
  markDigestDelivered,
  resolveCommentThread,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'digest-feed-')), 'db.sqlite') })
  setDb(db)
})

function seed(opts: { threadBy: string }) {
  const workspace = createPageWorkspace('Feed')
  const page = createStoredPage({ workspaceId: workspace.id, title: 'Plans', markdown: 'Body.' })
  createCommentThread(
    { id: 't1', workspaceId: workspace.id, pageId: page.id, createdBy: opts.threadBy },
    { now: 1_000 },
  )
  return { page, workspace }
}

const feed = (pageIds: string[], until = 10_000) =>
  listDigestEvents({ userId: 'me', visiblePageIds: pageIds, since: 0, until })

describe('529 digest deliveries', () => {
  it('is registered once and in numeric order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 529)).toHaveLength(1)
  })
})

describe('digest feed', () => {
  it('lists a mention of the reader, but not a reply in a thread someone else opened', () => {
    const { page } = seed({ threadBy: 'other' })
    addThreadComment(
      { id: 'c1', threadId: 't1', body: 'hi', authorId: 'other', mentionedUserIds: ['me'] },
      { now: 2_000 },
    )
    addThreadComment({ id: 'c2', threadId: 't1', body: 'more', authorId: 'third' }, { now: 3_000 })
    expect(feed([page.id]).map((e) => e.id)).toEqual(['mentions:c1'])
  })

  it('lists replies in threads the reader opened, never their own comments', () => {
    const { page } = seed({ threadBy: 'me' })
    addThreadComment({ id: 'c1', threadId: 't1', body: 'reply', authorId: 'other' }, { now: 2_000 })
    addThreadComment({ id: 'c2', threadId: 't1', body: 'mine', authorId: 'me' }, { now: 3_000 })
    expect(feed([page.id]).map((e) => e.id)).toEqual(['replies:c1'])
  })

  it('lists a resolution of a thread the reader opened as one settled line', () => {
    const { page, workspace } = seed({ threadBy: 'me' })
    resolveCommentThread(
      { id: 't1', workspaceId: workspace.id, actorId: 'other' },
      { now: 4_000 },
    )
    const [event] = feed([page.id])
    expect(event).toMatchObject({ id: 'resolutions:t1', section: 'resolutions', settled: true })
  })

  it('leaves out a page the reader can no longer open, and events outside the period', () => {
    const { page } = seed({ threadBy: 'me' })
    addThreadComment({ id: 'c1', threadId: 't1', body: 'reply', authorId: 'other' }, { now: 2_000 })
    expect(feed([])).toEqual([])
    expect(feed([page.id], 1_500)).toEqual([])
  })
})

describe('digest deliveries', () => {
  it('marks each key once, so re-running the same period adds nothing', () => {
    expect(markDigestDelivered({ userId: 'me', runId: 'r1', keys: ['a', 'b'] }, { now: 5 })).toBe(2)
    expect(markDigestDelivered({ userId: 'me', runId: 'r2', keys: ['a', 'b'] }, { now: 6 })).toBe(0)
    expect(markDigestDelivered({ userId: 'me', runId: 'r3', keys: ['b', 'c', 'c'] })).toBe(1)
    expect([...deliveredDigestKeys('me', ['a', 'b', 'c', 'd'])].sort()).toEqual(['a', 'b', 'c'])
  })

  it('keeps one person’s deliveries from hiding another’s events', () => {
    markDigestDelivered({ userId: 'me', runId: 'r1', keys: ['a'] })
    expect(deliveredDigestKeys('you', ['a']).size).toBe(0)
  })
})
