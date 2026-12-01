/** Migration 392 and the collab op log repository. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { collabOpsRepo as repo, initDb, setDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'co-')), 'db.sqlite') })
  setDb(db)
})

const op = (n: number, replica = 'A') => ({
  opKey: `i:${n}@${replica}`,
  replica,
  opJson: JSON.stringify({ k: 'bi', id: { c: n, r: replica }, after: null, block: `b${n}` }),
})

describe('392 collab ops', () => {
  it('is registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 392)).toHaveLength(1)
  })

  it('appends in arrival order and ignores a repeated op key', () => {
    const first = repo.appendOps('p1', [op(1), op(2)], { db })
    expect(first.added).toBe(2)
    expect(first.lastSeq).toBeGreaterThan(0)
    const again = repo.appendOps('p1', [op(2), op(3)], { db })
    expect(again.added).toBe(1)
    expect(repo.listOpsSince('p1', 0, 10, { db }).map((r) => r.opKey)).toEqual([
      'i:1@A',
      'i:2@A',
      'i:3@A',
    ])
  })

  it('pages by sequence number and scopes by page', () => {
    repo.appendOps('p1', [op(1), op(2), op(3)], { db })
    repo.appendOps('p2', [op(1)], { db })
    const page1 = repo.listOpsSince('p1', 0, 2, { db })
    expect(page1).toHaveLength(2)
    const rest = repo.listOpsSince('p1', page1[1]!.id, 2, { db })
    expect(rest.map((r) => r.opKey)).toEqual(['i:3@A'])
    expect(repo.listOpsSince('p1', repo.lastSeq('p1', { db }), 5, { db })).toEqual([])
    expect(repo.lastSeq('nope', { db })).toBe(0)
  })
})
