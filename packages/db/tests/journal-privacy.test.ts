/** Migration 332, the journal_privacy repository and the gates that read it (spec 33.05 JRA-503). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  getPendingEmbeddingTexts,
  initDb,
  journalEntries,
  journalPrivacy,
  journalPrivacyRepo as repo,
  searchAll,
  searchAllParsed,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'jp-')), 'db.sqlite') })
  setDb(db)
})

const seed = async () => {
  await db.insert(journalEntries).values({
    date: '2026-12-01',
    mood: 3,
    smallWins: '',
    gratitude: '',
    worryDump: 'zymurgyworry about the exam',
  })
}

const journalHits = (q: string) => searchAll(db, q).hits.filter((h) => h.kind === 'journal')

describe('332 journal privacy', () => {
  it('is registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 332)).toHaveLength(1)
  })

  it('reads as OFF with no row, without writing one', () => {
    expect(repo.getJournalPrivacy({ db })).toEqual({
      searchEnabled: false,
      noticeSeen: false,
      updatedAt: null,
    })
    expect(repo.isJournalSearchEnabled(db)).toBe(false)
    expect(db.select().from(journalPrivacy).all()).toEqual([])
  })

  it('updates one field at a time and keeps the other', () => {
    const t = new Date('2026-12-01T10:00:00Z')
    expect(repo.updateJournalPrivacy({ noticeSeen: true }, { db, now: t })).toMatchObject({
      searchEnabled: false,
      noticeSeen: true,
      updatedAt: t.toISOString(),
    })
    expect(repo.updateJournalPrivacy({ searchEnabled: true }, { db }).noticeSeen).toBe(true)
    expect(repo.isJournalSearchEnabled(db)).toBe(true)
    expect(repo.updateJournalPrivacy({ searchEnabled: false }, { db }).searchEnabled).toBe(false)
  })
})

describe('gates', () => {
  it('global search leaves journal text out until turned on', async () => {
    await seed()
    expect(journalHits('zymurgyworry')).toEqual([])
    repo.updateJournalPrivacy({ searchEnabled: true }, { db })
    expect(journalHits('zymurgyworry').length).toBeGreaterThan(0)
    repo.updateJournalPrivacy({ searchEnabled: false }, { db })
    expect(journalHits('zymurgyworry')).toEqual([])
  })

  it('a kind-scoped journal search is empty while off', async () => {
    await seed()
    expect(searchAll(db, 'zymurgyworry', 24, { kind: 'journal' }).hits).toEqual([])
  })

  it('the parsed search also leaves journal out while off', async () => {
    await seed()
    const parsed = { terms: ['zymurgyworry'], phrases: [], excluded: [], filters: [] }
    const off = searchAllParsed(db, parsed)
    expect(off.hits.filter((h) => h.kind === 'journal')).toEqual([])
    repo.updateJournalPrivacy({ searchEnabled: true }, { db })
    expect(
      searchAllParsed(db, parsed).hits.filter((h) => h.kind === 'journal').length,
    ).toBeGreaterThan(0)
  })

  it('the embedding index does not ask for journal text while off', async () => {
    await seed()
    expect(getPendingEmbeddingTexts(['journal'])).toEqual([])
    repo.updateJournalPrivacy({ searchEnabled: true }, { db })
    expect(getPendingEmbeddingTexts(['journal'])).toEqual([
      expect.objectContaining({ kind: 'journal' }),
    ])
  })
})
