/** Migration 393 and the collab seed. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { PageDoc, type Op } from '@learning-hub/core/collab-merge'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  collabFlagRepo,
  collabOpsRepo,
  collabSeedRepo as repo,
  initDb,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'cs-')), 'db.sqlite') })
  setDb(db)
})

const blocks = [
  { id: 'b1', text: 'Hello' },
  { id: 'b2', text: 'مرحبا' },
]

describe('393 collab seed', () => {
  it('is registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 393)).toHaveLength(1)
  })

  it('seeds once and replays into the same page', () => {
    expect(repo.isSeeded('p1', { db })).toBe(false)
    const first = repo.seedPage('p1', () => blocks, { db })
    expect(first.seeded).toBe(true)
    expect(repo.isSeeded('p1', { db })).toBe(true)
    const rows = collabOpsRepo.listOpsSince('p1', 0, 1000, { db })
    const doc = new PageDoc('me')
    doc.merge(rows.map((r) => JSON.parse(r.opJson) as Op))
    expect(doc.serialize()).toEqual(blocks)
  })

  it('a second call writes nothing, even if the blocks changed', () => {
    const first = repo.seedPage('p1', () => blocks, { db })
    const again = repo.seedPage('p1', () => [{ id: 'b1', text: 'Changed' }], { db })
    expect(again.seeded).toBe(false)
    expect(again.lastSeq).toBe(first.lastSeq)
  })

  it('reads the blocks inside the transaction and seeds other pages separately', () => {
    let reads = 0
    repo.seedPage('p1', () => (reads++, blocks), { db })
    repo.seedPage('p1', () => (reads++, blocks), { db })
    expect(reads).toBe(1)
    expect(repo.seedPage('p2', () => [], { db }).seeded).toBe(true)
  })

  it('rolls back the marker when reading fails', () => {
    expect(() =>
      repo.seedPage(
        'p3',
        () => {
          throw new Error('boom')
        },
        { db },
      ),
    ).toThrow('boom')
    expect(repo.isSeeded('p3', { db })).toBe(false)
  })
})

describe('reconcilePage (off-to-on re-entry)', () => {
  const replay = (pageId: string) => {
    const rows = collabOpsRepo.listOpsSince(pageId, 0, 1000, { db })
    const doc = new PageDoc('me')
    doc.merge(rows.map((r) => JSON.parse(r.opJson) as Op))
    return doc
  }

  it('appends corrective ops that realign the log with the saved page', () => {
    repo.seedPage('p1', () => blocks, { db })
    const edited = [
      { id: 'b1', text: 'Hello, revised while off' },
      { id: 'b2', text: 'مرحبا' },
      { id: 'b3', text: 'added while off' },
    ]
    const result = repo.reconcilePage('p1', () => edited, { db })
    expect(result).toEqual({ reconciled: true, ops: expect.any(Number) })
    expect(result.ops).toBeGreaterThan(0)
    expect(replay('p1').serialize()).toEqual(edited)
  })

  it('writes nothing when the log and the saved page agree, and is safe to run twice', () => {
    repo.seedPage('p1', () => blocks, { db })
    expect(repo.reconcilePage('p1', () => blocks, { db })).toEqual({ reconciled: true, ops: 0 })
    const edited = [{ id: 'b1', text: 'Changed' }]
    const first = repo.reconcilePage('p1', () => edited, { db })
    const second = repo.reconcilePage('p1', () => edited, { db })
    expect(first.ops).toBeGreaterThan(0)
    expect(second.ops).toBe(0)
    // b2 was deleted from the saved page while off: the doc keeps it (structure stays REST-owned),
    // while b1's text realigns.
    const doc = replay('p1')
    expect(doc.textOf('b1')).toBe('Changed')
    expect(doc.blockIds()).toContain('b2')
  })

  it('does nothing for a page that was never seeded', () => {
    expect(repo.reconcilePage('nope', () => blocks, { db })).toEqual({ reconciled: false, ops: 0 })
    expect(collabOpsRepo.listOpsSince('nope', 0, 1000, { db })).toHaveLength(0)
  })
})

describe('394 collab flags', () => {
  it('is registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 394)).toHaveLength(1)
  })

  it('is off without a row, and switches on and off per workspace', () => {
    expect(collabFlagRepo.isLive('w1', { db })).toBe(false)
    collabFlagRepo.setLive('w1', true, { db })
    expect(collabFlagRepo.isLive('w1', { db })).toBe(true)
    expect(collabFlagRepo.isLive('w2', { db })).toBe(false)
    collabFlagRepo.setLive('w1', false, { db })
    expect(collabFlagRepo.isLive('w1', { db })).toBe(false)
  })
})
