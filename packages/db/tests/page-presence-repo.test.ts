/** Migration 391 and the page presence repository. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { initDb, pagePresenceRepo as repo, setDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pp-')), 'db.sqlite') })
  setDb(db)
})

const beat = (over: Partial<Parameters<typeof repo.upsertHeartbeat>[0]> = {}) => ({
  pageId: 'p1',
  userId: 'u1',
  deviceId: 'd1',
  tabId: 't1',
  state: 'viewing',
  ...over,
})

describe('391 presence sessions', () => {
  it('is registered once, in order, inside the reserved block', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 391)).toHaveLength(1)
  })

  it('keeps one row per tab and keeps the first join time', () => {
    repo.upsertHeartbeat(beat(), { db, now: 1_000 })
    const second = repo.upsertHeartbeat(beat({ state: 'editing' }), { db, now: 16_000 })
    expect(second.state).toBe('editing')
    expect(second.joinedAt).toBe(1_000)
    expect(second.lastSeenAt).toBe(16_000)
    repo.upsertHeartbeat(beat({ tabId: 't2' }), { db, now: 16_000 })
    expect(repo.listPageSessions('p1', { db, now: 16_000 })).toHaveLength(2)
  })

  it('stores the cursor with its time and keeps it when a beat sends none', () => {
    repo.upsertHeartbeat(beat({ cursor: { blockId: 'b', anchor: 1, head: 3 } }), { db, now: 5 })
    repo.upsertHeartbeat(beat(), { db, now: 10 })
    const [row] = repo.listPageSessions('p1', { db, now: 10 })
    expect(JSON.parse(row!.cursorJson!)).toEqual({ blockId: 'b', anchor: 1, head: 3, updatedAt: 5 })
    repo.upsertHeartbeat(beat({ cursor: null }), { db, now: 20 })
    expect(repo.listPageSessions('p1', { db, now: 20 })[0]!.cursorJson).toBeNull()
  })

  it('forgets a tab 60 s after its last heartbeat', () => {
    repo.upsertHeartbeat(beat(), { db, now: 0 })
    expect(repo.listPageSessions('p1', { db, now: 59_999 })).toHaveLength(1)
    expect(repo.listPageSessions('p1', { db, now: 60_000 })).toHaveLength(0)
  })

  it('scopes rows to the page and removes a tab or a person', () => {
    repo.upsertHeartbeat(beat(), { db, now: 0 })
    repo.upsertHeartbeat(beat({ pageId: 'p2' }), { db, now: 0 })
    repo.upsertHeartbeat(beat({ tabId: 't2' }), { db, now: 0 })
    expect(repo.listPageSessions('p2', { db, now: 0 })).toHaveLength(1)
    expect(
      repo.removeTab({ pageId: 'p1', userId: 'u1', deviceId: 'd1', tabId: 't2' }, { db }),
    ).toBe(true)
    expect(
      repo.removeTab({ pageId: 'p1', userId: 'u1', deviceId: 'd1', tabId: 't2' }, { db }),
    ).toBe(false)
    expect(repo.removeUserFromPage('p1', 'u1', { db })).toBe(1)
    expect(repo.listPageSessions('p2', { db, now: 0 })).toHaveLength(1)
  })
})
