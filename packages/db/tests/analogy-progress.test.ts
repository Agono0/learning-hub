/** Analogy and apprenticeship progress (spec 39 file 08, APT-801): migration 265 and the repo. */
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { analogyApprenticeshipProgressMigration } from '../src/migrations/265-analogy-apprenticeship-progress'
import { createMigrationContext } from '../src/migrations/runner'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'analogy-')), 'db.sqlite') })
}

describe('migration 265', () => {
  it('creates the table and the suite index once, and is idempotent', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(
      raw as unknown as Parameters<typeof createMigrationContext>[0],
    )
    expect(analogyApprenticeshipProgressMigration.id).toBe(265)
    analogyApprenticeshipProgressMigration.up(ctx)
    analogyApprenticeshipProgressMigration.up(ctx)
    expect(ctx.hasTable('analogy_progress')).toBe(true)
    expect(ctx.hasColumn('analogy_progress', 'principle_ids')).toBe(true)
    expect(ctx.hasColumn('analogy_progress', 'apprenticeship_score')).toBe(true)
    raw
      .prepare(
        `INSERT INTO analogy_progress (suite_id, surface, created_at, updated_at)
         VALUES ('s1', 'analogy', '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z')`,
      )
      .run()
    const row = raw
      .prepare(`SELECT stage, principle_ids FROM analogy_progress WHERE suite_id = 's1'`)
      .get() as {
      stage: number
      principle_ids: string
    }
    expect(row.stage).toBe(1)
    expect(row.principle_ids).toBe('[]')
    expect(() =>
      raw
        .prepare(
          `INSERT INTO analogy_progress (suite_id, created_at, updated_at)
           VALUES ('s1', '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z')`,
        )
        .run(),
    ).toThrow()
  })
})

describe('analogy progress repo', () => {
  it('round-trips a suite snapshot through the schema-created table', async () => {
    const db = await setup()
    const { loadAnalogyProgress, saveAnalogyProgress } =
      await import('../src/repos/analogy-progress')
    expect(loadAnalogyProgress('analogy-basics', { db })).toBeNull()

    const saved = saveAnalogyProgress(
      {
        suiteId: 'analogy-basics',
        surface: 'analogy',
        principleIds: ['analogy-1', 'analogy-2'],
        answers: { p1: 'cause and effect', p2: 'shared structure' },
        analogyScore: 80,
      },
      { db, now: new Date('2026-12-01T02:00:00.000Z') },
    )
    expect(saved.suiteId).toBe('analogy-basics')
    expect(saved.principleIds).toEqual(['analogy-1', 'analogy-2'])
    expect(saved.answers).toEqual({ p1: 'cause and effect', p2: 'shared structure' })
    expect(saved.analogyScore).toBe(80)
    expect(saved.apprenticeshipScore).toBeNull()

    const loaded = loadAnalogyProgress('analogy-basics', { db })
    expect(loaded).not.toBeNull()
    expect(loaded!.principleIds).toEqual(['analogy-1', 'analogy-2'])
    expect(loaded!.updatedAt).toBe('2026-12-01T02:00:00.000Z')
  })

  it('replaces the row on a second save and keeps the fields the caller omits', async () => {
    const db = await setup()
    const { loadAnalogyProgress, listAnalogyProgress, saveAnalogyProgress } =
      await import('../src/repos/analogy-progress')
    saveAnalogyProgress(
      {
        suiteId: 'suite-a',
        surface: 'analogy',
        principleIds: ['a1'],
        answers: { q1: 'first' },
        analogyScore: 60,
      },
      { db, now: new Date('2026-12-01T01:00:00.000Z') },
    )
    saveAnalogyProgress(
      { suiteId: 'suite-a', surface: 'analogy', principleIds: ['a1', 'a2'] },
      { db, now: new Date('2026-12-01T03:00:00.000Z') },
    )
    const row = loadAnalogyProgress('suite-a', { db })!
    expect(row.principleIds).toEqual(['a1', 'a2'])
    expect(row.answers).toEqual({ q1: 'first' })
    expect(row.analogyScore).toBe(60)
    expect(row.updatedAt).toBe('2026-12-01T03:00:00.000Z')

    saveAnalogyProgress(
      { suiteId: 'suite-b', surface: 'apprenticeship', stage: 4, traceId: 'trace-3' },
      { db, now: new Date('2026-12-01T04:00:00.000Z') },
    )
    const list = listAnalogyProgress(10, { db })
    expect(list.map((r) => r.suiteId)).toEqual(['suite-b', 'suite-a'])
    expect(list[0].surface).toBe('apprenticeship')
    expect(list[0].stage).toBe(4)
    expect(list[0].traceId).toBe('trace-3')
  })

  it('clamps scores to 0 to 100 and the stage to 1 to 6', async () => {
    const db = await setup()
    const { saveAnalogyProgress } = await import('../src/repos/analogy-progress')
    const high = saveAnalogyProgress(
      { suiteId: 'suite-high', surface: 'analogy', analogyScore: 140 },
      { db },
    )
    expect(high.analogyScore).toBe(100)
    const low = saveAnalogyProgress(
      { suiteId: 'suite-low', surface: 'apprenticeship', stage: 12, apprenticeshipScore: -5 },
      { db },
    )
    expect(low.apprenticeshipScore).toBe(0)
    expect(low.stage).toBe(6)
    const zero = saveAnalogyProgress(
      { suiteId: 'suite-zero', surface: 'analogy', stage: 0 },
      { db },
    )
    expect(zero.stage).toBe(1)
  })
})
