/**
 * The stored length of a source body (#5806, migration 757).
 *
 * The shelf used to receive every document body so the client could count its words. The count now
 * lives beside the text: written when the text arrives, recounted when the text is patched, and
 * backfilled once for rows that predate the column. These cases hold all three, plus the projection
 * that lets a list read skip the body entirely.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { countWords } from '@learning-hub/core/word-count'
import { initDb } from '../src/index'
import { MIGRATIONS, createMigrationContext, runMigrations } from '../src/migrations'
import { createSource, listSourceShelf, updateSource } from '../src/repos/reading'

const fresh = () => initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-source-words-')), 'w.db') })

const SENTENCE = 'The river carried the light downstream and the reader followed it to the end. '
const BODY = SENTENCE.repeat(50)

describe('migration 757, the stored word count', () => {
  it('is registered once and in id order', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids.filter((id) => id === 757)).toHaveLength(1)
    expect([...ids].sort((a, b) => a - b)).toEqual(ids)
  })

  it('gives a fresh database the column', async () => {
    const db = await fresh()
    const columns = db.$client.prepare('PRAGMA table_info(sources)').all() as { name: string }[]
    expect(columns.map((c) => c.name)).toContain('word_count')
  })

  it('backfills a row written before the column, and recounts nothing on a second run', async () => {
    const db = await fresh()
    const created = createSource({ kind: 'paste', title: 'Old row', content: BODY }, { db })
    // Simulate a row that predates the column: the body is there, the count is not.
    db.$client.prepare('UPDATE sources SET word_count = NULL WHERE id = ?').run(created.id)

    const step = MIGRATIONS.find((m) => m.id === 757)!
    const ctx = createMigrationContext(db.$client)
    step.up(ctx)

    const row = db.$client
      .prepare('SELECT word_count FROM sources WHERE id = ?')
      .get(created.id) as { word_count: number | null }
    expect(row.word_count).toBe(countWords(BODY))

    // A second open of the same database must not touch a row that already has a count.
    db.$client.prepare('UPDATE sources SET word_count = 7 WHERE id = ?').run(created.id)
    step.up(createMigrationContext(db.$client))
    const again = db.$client
      .prepare('SELECT word_count FROM sources WHERE id = ?')
      .get(created.id) as { word_count: number | null }
    expect(again.word_count).toBe(7)
  })
})

describe('the count is kept where the body is written', () => {
  it('counts on create', async () => {
    const db = await fresh()
    const created = createSource({ kind: 'article', title: 'New', content: BODY }, { db })
    expect(created.wordCount).toBe(countWords(BODY))
  })

  it('recounts when the body is patched', async () => {
    const db = await fresh()
    const created = createSource({ kind: 'article', title: 'Edited', content: BODY }, { db })
    const shorter = SENTENCE
    const updated = updateSource(created.id, { content: shorter }, { db, workspaceId: created.workspaceId })
    expect(updated?.wordCount).toBe(countWords(shorter))
  })
})

describe('the shelf projection', () => {
  it('carries the stored count and never the body', async () => {
    const db = await fresh()
    const created = createSource({ kind: 'article', title: 'Shelf', content: BODY }, { db })
    const shelf = listSourceShelf({ db, workspaceId: created.workspaceId, limit: 10 })
    const row = shelf.sources.find((r) => r.id === created.id)!
    expect(row).toBeDefined()
    expect(row).not.toHaveProperty('content')
    expect(row.wordCount).toBe(countWords(BODY))
    expect(row.title).toBe('Shelf')
  })

  it('scopes the shelf to its workspace', async () => {
    const db = await fresh()
    createSource({ kind: 'article', title: 'Mine', content: BODY }, { db })
    const other = listSourceShelf({ db, workspaceId: 'someone-else', limit: 10 })
    expect(other.sources).toHaveLength(0)
  })
})

describe('the migration runs on open', () => {
  it('leaves a migrated database with every count filled', async () => {
    const db = await fresh()
    createSource({ kind: 'paste', title: 'A', content: BODY }, { db })
    createSource({ kind: 'paste', title: 'B', content: SENTENCE }, { db })
    runMigrations(db.$client, MIGRATIONS)
    const rows = db.$client.prepare('SELECT word_count FROM sources').all() as {
      word_count: number | null
    }[]
    expect(rows).toHaveLength(2)
    expect(rows.every((r) => r.word_count !== null)).toBe(true)
  })
})
