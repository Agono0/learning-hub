/**
 * The recovered courses and social migrations keep their original ids (112-117, 142-157, 166-179).
 * A fresh database records them all in order; a database that is already at 186 without them
 * applies exactly those ids and nothing else; a database that already recorded them applies
 * nothing twice. The adoption columns registered for this lane all exist in the migrated schema.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  LEGACY_ACTOR_COLUMNS,
  adoptLegacyActor,
  initDb,
  issuePairing,
  redeemPairing,
} from '../src/index'
import { MIGRATIONS, runMigrations } from '../src/migrations'

const L9_IDS = [
  ...[112, 113, 114, 115, 116, 117],
  ...Array.from({ length: 16 }, (_, i) => 142 + i),
  ...Array.from({ length: 14 }, (_, i) => 166 + i),
]
const fresh = () => initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-l9-mig-')), 'm.db') })
const recorded = (raw: { prepare: (s: string) => { all: () => unknown[] } }) =>
  (raw.prepare('SELECT id FROM schema_migrations').all() as { id: number }[]).map((r) => r.id)

describe('recovered L9 migrations', () => {
  it('are registered once each, in strictly increasing id order', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    for (const id of L9_IDS) expect(ids.filter((x) => x === id)).toHaveLength(1)
    expect([...ids].sort((a, b) => a - b)).toEqual(ids)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('all apply on a fresh database', async () => {
    const db = await fresh()
    const ids = recorded(db.$client)
    for (const id of L9_IDS) expect(ids).toContain(id)
  })

  it('apply exactly the missing ids on a database already at 186, and only once', async () => {
    const db = await fresh()
    const raw = db.$client
    raw.exec(`DELETE FROM schema_migrations WHERE id IN (${L9_IDS.join(',')})`)
    const first = runMigrations(raw, MIGRATIONS)
    expect(first.applied.map((a) => a.id).sort((a, b) => a - b)).toEqual(L9_IDS)
    const second = runMigrations(raw, MIGRATIONS)
    expect(second.applied).toEqual([])
  })

  it('apply nothing on a database that recorded these ids already', async () => {
    const db = await fresh()
    expect(runMigrations(db.$client, MIGRATIONS).applied).toEqual([])
  })

  it('keep rows that exist when a recorded step is replayed', async () => {
    const db = await fresh()
    const raw = db.$client
    raw.pragma('foreign_keys = OFF')
    raw.exec(
      `INSERT INTO course_notices_sent (course_id, user_id, kind, sent_at) VALUES (1, 'u', 'k', 1); DELETE FROM schema_migrations WHERE id = 112;`,
    )
    expect(runMigrations(raw, MIGRATIONS).applied.map((a) => a.id)).toEqual([112])
    expect(raw.prepare('SELECT user_id FROM course_notices_sent').get()).toEqual({ user_id: 'u' })
  })

  it('register adoption columns that all exist in the migrated schema', async () => {
    const db = await fresh()
    const p = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const r = redeemPairing({ secret: p.secret, kind: 'browser', deviceLabel: 'x' }, { db })
    if (!r.ok) throw new Error('pair failed')
    const l9 = LEGACY_ACTOR_COLUMNS.filter((c) =>
      ['enrollments', 'submissions', 'extensions', 'accommodations', 'attempt_runs'].includes(
        c.table,
      ),
    )
    expect(l9.length).toBeGreaterThan(0)
    const report = adoptLegacyActor({ from: 'default' }, { db })
    expect(report.skipped.filter((s) => s.reason === 'column not found')).toEqual([])
  })
})
