/** Migrations 327 and 328, the auto tag repository and the usage reads (RLS-003, RLS-004, RLS-005). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  captureAutoTagsRepo as repo,
  captureRulesRepo,
  captureUsageRepo,
  createQuickCapture,
  initDb,
  quickCaptures,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { SKIP_TABLES, computeRecordNaturalKey } from '../src/sync'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'cat-')), 'db.sqlite') })
  setDb(db)
})

const row = (id: number) => db.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()!

describe('327 and 328', () => {
  it('registers both migrations once, in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    for (const id of [327, 328]) expect(MIGRATIONS.filter((m) => m.id === id)).toHaveLength(1)
  })

  it('syncs patterns by their key', () => {
    expect(SKIP_TABLES.has('capture_auto_tag_patterns')).toBe(false)
    expect(computeRecordNaturalKey('capture_auto_tag_patterns', { pattern_key: 'pat_1' })).toBe(
      'pat:pat_1',
    )
  })

  it('keeps the partial unique index on the key (a tombstone frees it)', () => {
    const idx = db.$client
      .prepare("SELECT sql FROM sqlite_master WHERE name = 'capture_auto_tag_patterns_key_uq'")
      .get() as { sql: string }
    expect(idx.sql).toMatch(/WHERE "deleted_at" IS NULL/)
  })
})

describe('auto tags', () => {
  it('a new capture earns a marked auto tag from a pattern, through the rules entry point', () => {
    repo.addPattern({ tag: 'cs101', matches: ['CS101'] }, { db })
    const c = createQuickCapture({
      text: 'notes for CS101 week 2',
      sourceUrl: null,
      sourceTitle: null,
      tags: ['manual'],
    })
    captureRulesRepo.applyRulesToCapture(c.id, { db })
    expect(row(c.id).tags).toEqual(['manual', 'cs101'])
    expect(row(c.id).autoTags).toEqual(['cs101'])
  })

  it('works on Arabic text', () => {
    repo.addPattern({ tag: 'رياضيات', matches: ['الرياضيات'] }, { db })
    const c = createQuickCapture({
      text: 'محاضرة الرِّياضيّات',
      sourceUrl: null,
      sourceTitle: null,
      tags: [],
    })
    repo.applyAutoTags(c.id, { db })
    expect(row(c.id).autoTags).toEqual(['رياضيات'])
  })

  it('a removed auto tag stays removed for that capture and a manual tag is just removed', () => {
    repo.addPattern({ tag: 'cs101', matches: ['CS101'] }, { db })
    const c = createQuickCapture({
      text: 'CS101',
      sourceUrl: null,
      sourceTitle: null,
      tags: ['keep'],
    })
    repo.applyAutoTags(c.id, { db })
    expect(repo.removeTagFromCapture(c.id, 'CS101', { db })).toBe(true)
    expect(row(c.id).tags).toEqual(['keep'])
    expect(row(c.id).removedTags).toEqual(['cs101'])
    expect(repo.applyAutoTags(c.id, { db })).toEqual([])
    repo.removeTagFromCapture(c.id, 'keep', { db })
    expect(row(c.id).tags).toEqual([])
    expect(row(c.id).removedTags).toEqual(['cs101'])
  })

  it('a paused or deleted pattern adds nothing, and a bad pattern is refused', () => {
    const r = repo.addPattern({ tag: 't', matches: ['alpha'] }, { db })
    if (!r.ok) throw new Error('add failed')
    repo.setPatternEnabled(r.pattern.id, false, { db })
    const c = createQuickCapture({ text: 'alpha', sourceUrl: null, sourceTitle: null, tags: [] })
    expect(repo.applyAutoTags(c.id, { db })).toEqual([])
    repo.setPatternEnabled(r.pattern.id, true, { db })
    repo.removePattern(r.pattern.id, { db })
    expect(repo.listPatterns({ db })).toEqual([])
    expect(repo.addPattern({ tag: '', matches: ['a'] }, { db })).toEqual({
      ok: false,
      error: 'empty-tag',
    })
  })
})

describe('usage reads', () => {
  it('counts today and total size, and lists unfiled captures oldest first', () => {
    const a = createQuickCapture({ text: 'abc', sourceUrl: null, sourceTitle: null, tags: [] })
    const b = createQuickCapture({ text: 'مرحبا', sourceUrl: null, sourceTitle: 'T', tags: [] })
    db.update(quickCaptures)
      .set({ createdAt: '2020-01-01T00:00:00.000Z' })
      .where(eq(quickCaptures.id, a.id))
      .run()
    const u = captureUsageRepo.captureUsage('2024-01-01T00:00:00.000Z', { db })
    expect(u.itemsToday).toBe(1)
    expect(u.totalBytes).toBe(3 + 10 + 1)
    expect(captureUsageRepo.unfiledCaptures(10, { db }).map((r) => r.id)).toEqual([a.id, b.id])
    db.update(quickCaptures).set({ course: 'CS' }).where(eq(quickCaptures.id, a.id)).run()
    expect(captureUsageRepo.unfiledCaptures(10, { db }).map((r) => r.id)).toEqual([b.id])
  })
})
