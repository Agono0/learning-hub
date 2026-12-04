/** Migration 629 and the server capture queue (CRL-007, board #2065 CAP-8). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { captureQueueMigration } from '../src/migrations/629-capture-queue'
import { createMigrationContext } from '../src/migrations/runner'
import * as repo from '../src/repos/capture-queue'
import { initDb, setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'cq-')), 'db.sqlite') })
  setDb(db)
})
const at = (s: number) => new Date(Date.UTC(2026, 11, 4, 12, 0, s))
const add = (n: string, s: number, account = 'me') =>
  repo.enqueue(
    { account, clientId: n, path: '/api/hud/capture', bodyRef: `blob:${n}` },
    { now: at(s) },
  )

describe('629', () => {
  it('creates the table twice without error and registers once, in order', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    captureQueueMigration.up(ctx)
    captureQueueMigration.up(ctx)
    const cols = (
      raw.prepare('PRAGMA table_info("capture_queue")').all() as { name: string }[]
    ).map((c) => c.name)
    expect(cols).toEqual([
      'id',
      'account',
      'client_id',
      'path',
      'body_ref',
      'attempts',
      'state',
      'parked_reason',
      'queued_at',
      'next_attempt_at',
    ])
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  })
})

describe('capture queue', () => {
  it('returns the same row for a resent client id', () => {
    expect(add('a', 0).id).toBe(add('a', 5).id)
    expect(repo.listQueue('me')).toHaveLength(1)
  })

  it('keeps each account to its own queue', () => {
    add('a', 0)
    const other = add('b', 1, 'someone-else')
    expect(repo.listQueue('me')).toHaveLength(1)
    expect(repo.retryToFront('me', other.id)).toMatchObject({ ok: false, status: 404 })
    expect(repo.drain('someone-else', { now: at(2) }).items).toHaveLength(1)
  })

  it('an automatic retry keeps its place', () => {
    const a = add('a', 0)
    add('b', 1)
    const [taken] = repo.drain('me', { now: at(2) }).items
    expect(taken!.id).toBe(a.id)
    repo.fail('me', a.id, 'net', { now: at(3) })
    expect(repo.listQueue('me').map((r) => r.clientId)).toEqual(['a', 'b'])
    expect(repo.listQueue('me')[0]!.attempts).toBe(1)
  })

  it('parks on the fifth failure with the last code, and parked items go last and are not drained', () => {
    const a = add('a', 0)
    add('b', 1)
    for (let i = 0; i < 5; i++) {
      // each drain is far enough apart that the back-off has passed and the minute budget is fresh
      const t = at(1000 * (i + 1))
      const items = repo.drain('me', { now: t }).items
      expect(items.map((r) => r.clientId)).toContain('a')
      for (const it of items) {
        if (it.id === a.id) repo.fail('me', it.id, i === 4 ? 'server_500' : 'net', { now: t })
        else repo.complete('me', it.id)
      }
    }
    const list = repo.listQueue('me')
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({
      clientId: 'a',
      state: 'parked',
      attempts: 5,
      parkedReason: 'server_500',
    })
    expect(repo.drain('me', { now: at(9000) }).items).toHaveLength(0)
  })

  it('a user retry moves a parked item to the front and unparks it', () => {
    const a = add('a', 0)
    add('b', 1)
    add('c', 2)
    db.$client
      .prepare("UPDATE capture_queue SET state='parked', attempts=5, parked_reason='x' WHERE id=?")
      .run(a.id)
    const res = repo.retryToFront('me', a.id, { now: at(10) })
    expect(res).toMatchObject({ ok: true, template: 'capture.reliability.retryManual' })
    const list = repo.listQueue('me')
    expect(list.map((r) => r.clientId)).toEqual(['a', 'b', 'c'])
    expect(list[0]).toMatchObject({ state: 'queued', attempts: 0, parkedReason: null })
  })

  it('a user retry of a later item lands before the oldest waiting one', () => {
    add('a', 0)
    add('b', 1)
    const c = add('c', 2)
    expect(repo.retryToFront('me', c.id, { now: at(5) }).ok).toBe(true)
    expect(repo.listQueue('me').map((r) => r.clientId)).toEqual(['c', 'a', 'b'])
    expect(repo.drain('me', { now: at(6) }).items.map((r) => r.clientId)).toEqual(['c', 'a', 'b'])
  })

  it('refuses a retry of an item that is already sent', () => {
    const a = add('a', 0)
    repo.drain('me', { now: at(1) })
    repo.complete('me', a.id)
    expect(repo.retryToFront('me', a.id)).toMatchObject({ ok: false, status: 409 })
  })

  it('drains at most twenty items a minute across calls, then again after the minute', () => {
    for (let i = 0; i < 30; i++) add(`n${i}`, i)
    const first = repo.drain('me', { now: at(40) })
    expect(first.items).toHaveLength(20)
    const second = repo.drain('me', { now: at(50) })
    expect(second.items).toHaveLength(0)
    expect(second.waitMs).toBe(60_000)
    expect(repo.drain('me', { now: at(101) }).items).toHaveLength(10)
  })
})
