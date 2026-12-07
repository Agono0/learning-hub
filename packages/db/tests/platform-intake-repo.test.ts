/** Migrations 409 and 410 and the platform intake repository. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { SKIP_TABLES } from '../src/sync'
import { initDb, platformIntakeRepo as repo, setDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const t0 = new Date('2026-12-01T10:00:00Z')

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pi-')), 'db.sqlite') })
  setDb(db)
})

describe('409 and 410 registration', () => {
  it('registers once each, inside the lane block, in strict order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    for (const id of [409, 410]) expect(MIGRATIONS.filter((m) => m.id === id)).toHaveLength(1)
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids.indexOf(410)).toBe(ids.indexOf(409) + 1)
  })

  it('keeps both tables device-local', () => {
    expect(SKIP_TABLES.has('platform_intake_log')).toBe(true)
    expect(SKIP_TABLES.has('import_manifests')).toBe(true)
  })
})

describe('intake log', () => {
  it('records reason codes and lists newest first', () => {
    repo.recordIntakeEvent(
      { ownerId: 'actor-a', kind: 'deep_link', outcome: 'rejected', reason: 'unknown_action' },
      { db, now: t0 },
    )
    repo.recordIntakeEvent(
      {
        ownerId: 'actor-a',
        kind: 'share',
        outcome: 'rejected',
        reason: 'too_large',
        platform: 'android',
      },
      { db, now: t0 },
    )
    const rows = repo.listIntakeEvents('actor-a', { db })
    expect(rows.map((r) => r.reason)).toEqual(['too_large', 'unknown_action'])
    expect(rows[0]?.platform).toBe('android')
  })

  it('totals by kind, outcome and reason and counts a dropped flood once', () => {
    repo.recordIntakeEvent(
      {
        ownerId: 'actor-a',
        kind: 'deep_link',
        outcome: 'dropped',
        reason: 'rate_limited',
        count: 40,
      },
      { db },
    )
    repo.recordIntakeEvent(
      { ownerId: 'actor-a', kind: 'deep_link', outcome: 'rejected', reason: 'unknown_action' },
      { db },
    )
    repo.recordIntakeEvent(
      { ownerId: 'actor-a', kind: 'deep_link', outcome: 'rejected', reason: 'unknown_action' },
      { db },
    )
    const totals = repo.intakeTotals('actor-a', { db })
    expect(totals[0]).toMatchObject({ reason: 'rate_limited', total: 40 })
    expect(totals.find((t) => t.reason === 'unknown_action')?.total).toBe(2)
  })

  it('trims to the cap and clears', () => {
    for (let i = 0; i < repo.INTAKE_LOG_CAP + 15; i++) {
      repo.recordIntakeEvent(
        { ownerId: 'actor-a', kind: 'import', outcome: 'failed', reason: 'malformed' },
        { db },
      )
    }
    expect(repo.listIntakeEvents('actor-a', { db, limit: 1000 })).toHaveLength(repo.INTAKE_LOG_CAP)
    expect(repo.clearIntakeLog('actor-a', { db })).toBe(repo.INTAKE_LOG_CAP)
    expect(repo.listIntakeEvents('actor-a', { db })).toEqual([])
  })
})

describe('import manifests', () => {
  it('saves, updates and finds the unfinished batch for the resume prompt', () => {
    repo.saveImportManifest('actor-a', 'b1', '{"v":1}', '2026-12-01T09:00:00Z', false, {
      db,
      now: t0,
    })
    expect(repo.latestUnfinishedManifest('actor-a', { db })?.batchId).toBe('b1')
    repo.saveImportManifest('actor-a', 'b1', '{"v":2}', '2026-12-01T09:00:00Z', true, {
      db,
      now: t0,
    })
    const row = repo.getImportManifest('actor-a', 'b1', { db })
    expect(row?.manifest).toBe('{"v":2}')
    expect(row?.finishedAt).toBe(t0.toISOString())
    expect(repo.latestUnfinishedManifest('actor-a', { db })).toBeUndefined()
  })

  it('keeps the first finish time and trims finished batches but never unfinished ones', () => {
    repo.saveImportManifest('actor-a', 'open', '{}', '2026-12-01T00:00:00Z', false, { db })
    for (let i = 0; i < repo.FINISHED_MANIFEST_CAP + 3; i++) {
      repo.saveImportManifest(
        'actor-a',
        `done-${i}`,
        '{}',
        `2026-12-01T01:${String(i).padStart(2, '0')}:00Z`,
        true,
        {
          db,
          now: new Date(t0.getTime() + i * 1000),
        },
      )
    }
    const all = repo.listImportManifests('actor-a', { db })
    expect(all.filter((r) => r.finishedAt !== null)).toHaveLength(repo.FINISHED_MANIFEST_CAP)
    expect(all.some((r) => r.batchId === 'open')).toBe(true)
    expect(all.some((r) => r.batchId === 'done-0')).toBe(false)
  })

  it('discards a batch', () => {
    repo.saveImportManifest('actor-a', 'b2', '{}', '2026-12-01T09:00:00Z', false, { db })
    expect(repo.discardImportManifest('actor-a', 'b2', { db })).toBe(true)
    expect(repo.discardImportManifest('actor-a', 'b2', { db })).toBe(false)
  })
})

describe('750 intake ownership', () => {
  it('registers once, in id order after 749', () => {
    // Not "750 is the last id": that was true when 750 was the newest migration, and 751, 752 and
    // 753 have landed since. What the registry has to keep is one row per id, in ascending order.
    const ids = MIGRATIONS.map((m) => m.id)
    expect(MIGRATIONS.filter((m) => m.id === 750)).toHaveLength(1)
    const at = ids.indexOf(750)
    expect(at).toBeGreaterThan(0)
    expect(ids[at - 1]).toBe(749)
    expect(ids[at + 1]).toBe(751)
  })

  it("discards only its own batch and leaves another principal's alone", () => {
    repo.saveImportManifest('actor-a', 'b1', '{}', '2026-12-01T09:00:00Z', false, { db })
    expect(repo.discardImportManifest('actor-b', 'b1', { db })).toBe(false)
    expect(repo.getImportManifest('actor-a', 'b1', { db })).toBeDefined()
    expect(repo.getImportManifest('actor-b', 'b1', { db })).toBeUndefined()
    expect(repo.discardImportManifest('actor-a', 'b1', { db })).toBe(true)
  })

  it('refuses to take over a batch id another principal opened', () => {
    repo.saveImportManifest('actor-a', 'shared', '{"v":1}', '2026-12-01T09:00:00Z', false, { db })
    expect(
      repo.saveImportManifest('actor-b', 'shared', '{"v":2}', '2026-12-01T09:00:00Z', false, {
        db,
      }),
    ).toBeNull()
    expect(repo.getImportManifest('actor-a', 'shared', { db })?.manifest).toBe('{"v":1}')
  })

  it('clears only its own log rows', () => {
    repo.recordIntakeEvent(
      { ownerId: 'actor-a', kind: 'share', outcome: 'rejected', reason: 'too_large' },
      { db },
    )
    repo.recordIntakeEvent(
      { ownerId: 'actor-b', kind: 'share', outcome: 'rejected', reason: 'too_large' },
      { db },
    )
    expect(repo.clearIntakeLog('actor-b', { db })).toBe(1)
    expect(repo.listIntakeEvents('actor-a', { db })).toHaveLength(1)
    expect(repo.listIntakeEvents('actor-b', { db })).toHaveLength(0)
  })
})
