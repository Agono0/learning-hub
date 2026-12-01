/** Weekly journal reflections (spec 33, JRA-602): migration 259 shape, the repo and its rules. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { journalReflectionsMigration } from '../src/migrations/259-journal-reflections'
import { createMigrationContext } from '../src/migrations/runner'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'journalreflections-')), 'db.sqlite') })
}

const WEEK = '2026-11-30'

describe('migration 259 journal reflections', () => {
  it('creates the table on a database that does not have it yet', async () => {
    const db = await setup()
    const raw = db.$client
    raw.exec('DROP TABLE IF EXISTS journal_reflections')
    const ctx = createMigrationContext(raw)
    journalReflectionsMigration.up(ctx)
    // idempotent: a second run is a no-op, not an error
    journalReflectionsMigration.up(ctx)
    const cols = raw.prepare('PRAGMA table_info(journal_reflections)').all() as { name: string }[]
    expect(cols.map((c) => c.name).sort()).toEqual([
      'answer',
      'created_at',
      'id',
      'prompt_index',
      'prompt_text',
      'updated_at',
      'week_start',
    ])
    expect(journalReflectionsMigration.id).toBe(259)
  })
})

describe('journal reflections repo', () => {
  it('stores one answer per prompt per week and reads it back in prompt order', async () => {
    const db = await setup()
    const { listJournalReflections, saveJournalReflection } =
      await import('../src/repos/journal-reflections')
    expect(listJournalReflections(WEEK, { db })).toEqual([])

    const second = saveJournalReflection(
      { weekStart: WEEK, promptIndex: 1, promptText: 'Second prompt', answer: '  an answer  ' },
      { db, now: new Date('2026-12-01T10:00:00.000Z') },
    )
    expect(second.removed).toBe(false)
    expect(second.row?.answer).toBe('an answer')
    expect(second.row?.createdAt).toBe('2026-12-01T10:00:00.000Z')

    saveJournalReflection(
      { weekStart: WEEK, promptIndex: 0, promptText: 'First prompt', answer: 'first answer' },
      { db },
    )
    const rows = listJournalReflections(WEEK, { db })
    expect(rows.map((r) => r.promptIndex)).toEqual([0, 1])
    expect(rows.map((r) => r.answer)).toEqual(['first answer', 'an answer'])
  })

  it('overwrites the same prompt instead of adding a second row, and keeps the prompt text current', async () => {
    const db = await setup()
    const { listJournalReflections, saveJournalReflection } =
      await import('../src/repos/journal-reflections')
    saveJournalReflection(
      { weekStart: WEEK, promptIndex: 2, promptText: 'Old wording', answer: 'one' },
      { db },
    )
    saveJournalReflection(
      { weekStart: WEEK, promptIndex: 2, promptText: 'New wording', answer: 'two' },
      { db },
    )
    const rows = listJournalReflections(WEEK, { db })
    expect(rows).toHaveLength(1)
    expect(rows[0]?.answer).toBe('two')
    expect(rows[0]?.promptText).toBe('New wording')
  })

  it('treats a blank answer as skipping the prompt and removes the row', async () => {
    const db = await setup()
    const { getJournalReflection, listJournalReflections, saveJournalReflection } =
      await import('../src/repos/journal-reflections')
    saveJournalReflection(
      { weekStart: WEEK, promptIndex: 0, promptText: 'P', answer: 'written' },
      { db },
    )
    expect(getJournalReflection(WEEK, 0, { db })?.answer).toBe('written')

    const cleared = saveJournalReflection(
      { weekStart: WEEK, promptIndex: 0, promptText: 'P', answer: '   ' },
      { db },
    )
    expect(cleared.removed).toBe(true)
    expect(cleared.row).toBeNull()
    expect(listJournalReflections(WEEK, { db })).toEqual([])

    // clearing a prompt that was never answered is a no-op, not an error
    expect(
      saveJournalReflection(
        { weekStart: WEEK, promptIndex: 2, promptText: 'P', answer: '' },
        { db },
      ).removed,
    ).toBe(false)
  })

  it('keeps weeks apart and answers only their own week', async () => {
    const db = await setup()
    const { listJournalReflections, saveJournalReflection } =
      await import('../src/repos/journal-reflections')
    saveJournalReflection(
      { weekStart: WEEK, promptIndex: 0, promptText: 'P', answer: 'this week' },
      { db },
    )
    saveJournalReflection(
      { weekStart: '2026-12-07', promptIndex: 0, promptText: 'P', answer: 'next week' },
      { db },
    )
    expect(listJournalReflections(WEEK, { db }).map((r) => r.answer)).toEqual(['this week'])
    expect(listJournalReflections('2026-12-07', { db }).map((r) => r.answer)).toEqual(['next week'])
  })
})
