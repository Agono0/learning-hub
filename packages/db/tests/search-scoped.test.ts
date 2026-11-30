import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  initDb,
  notes,
  cards,
  decks,
  quotes,
  ideas,
  searchAll,
  type LearningHubDB,
} from '../src/index'
import type { SearchKind } from '../src/repos/search'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-scoped-')), 'search.db') })
  for (let i = 0; i < 32; i++)
    await db.insert(notes).values({ title: `Scopedtoken note ${i}`, content: 'scopedtoken body' })
  const [deck] = await db.insert(decks).values({ name: 'Scope deck' }).returning()
  for (let i = 0; i < 12; i++)
    await db.insert(cards).values({
      deckId: deck!.id,
      type: 'basic',
      due: new Date().toISOString(),
      content: { basic: { front: `scopedtoken card ${i}`, back: 'body' } } as never,
    })
  for (let i = 0; i < 12; i++)
    await db.insert(ideas).values({ title: `scopedtoken idea ${i}`, content: 'body' })
  for (let i = 0; i < 30; i++)
    await db.insert(quotes).values({ text: `scopedtoken quote ${i}`, author: 'Fixture' })
})
describe('source-scoped library search', () => {
  it('keeps old positional callers capped per kind without continuation fields', () => {
    const legacy = searchAll(db, 'scopedtoken')
    expect(legacy.hits.filter((hit) => hit.kind === 'note')).toHaveLength(8)
    expect(legacy.hits.length).toBeLessThanOrEqual(24)
    expect(legacy).not.toHaveProperty('hasMore')
    expect(searchAll(db, 'scopedtoken', 2).hits).toHaveLength(2)
  })
  it('retrieves more than the legacy per-kind cap, including later surfaces', () => {
    expect(searchAll(db, 'scopedtoken').hits.some((hit) => hit.kind === 'quote')).toBe(false)
    const result = searchAll(db, 'scopedtoken', 24, { kind: 'quote' })
    expect(result.hits).toHaveLength(24)
    expect(result.hits.every((hit) => hit.kind === 'quote')).toBe(true)
    expect(result.hasMore).toBe(true)
    expect(result.nextOffset).toBe(24)
  })
  it('paginates deterministically without duplicates and uses a real sentinel', () => {
    const first = searchAll(db, 'scopedtoken', 24, { kind: 'quote' })
    const last = searchAll(db, 'scopedtoken', 24, { kind: 'quote', offset: 24 })
    expect(last.hits).toHaveLength(6)
    expect(last.hasMore).toBe(false)
    expect(last.nextOffset).toBeNull()
    expect(new Set([...first.hits, ...last.hits].map((hit) => hit.id)).size).toBe(30)
    expect(searchAll(db, 'scopedtoken', 24, { kind: 'quote' })).toEqual(first)
  })
  it('handles empty scope, missing matches, invalid kinds and control bytes without writes', () => {
    expect(searchAll(db, '', 24, { kind: 'note' }).hits).toEqual([])
    expect(searchAll(db, 'notfoundxyz', 24, { kind: 'quote' }).hasMore).toBe(false)
    expect(
      searchAll(db, 'scopedtoken', 24, { kind: 'notes; DROP TABLE notes' as SearchKind }).hits,
    ).toEqual([])
    expect(searchAll(db, '\u0000scopedtoken\u001f', 24, { kind: 'quote' }).hits).toHaveLength(24)
  })
  it('bounds invalid programmatic limits and offsets', () => {
    expect(searchAll(db, 'scopedtoken', Infinity, { kind: 'note' }).hits).toHaveLength(24)
    expect(searchAll(db, 'scopedtoken', -5, { kind: 'note', offset: -3 }).hits).toHaveLength(1)
    expect(searchAll(db, 'scopedtoken', 10000, { kind: 'note' }).hits).toHaveLength(32)
    expect(searchAll(db, 'scopedtoken', 24, { kind: 'note', offset: 5000 }).nextOffset).toBeNull()
  })
  it('bounds LIKE at the source and preserves stable ID pages', () => {
    db.run('ALTER TABLE fts_notes RENAME TO fts_notes_scoped_off')
    try {
      const first = searchAll(db, 'scopedtoken', 20, { kind: 'quote' })
      const last = searchAll(db, 'scopedtoken', 20, { kind: 'quote', offset: 20 })
      expect(first.mode).toBe('like')
      expect(first.hits).toHaveLength(20)
      expect(first.hasMore).toBe(true)
      expect(last.hits).toHaveLength(10)
      expect(last.hasMore).toBe(false)
      const ids = [...first.hits, ...last.hits].map((hit) => hit.id)
      expect(ids).toEqual([...ids].sort((a, b) => a - b))
      expect(new Set(ids).size).toBe(30)
      expect(searchAll(db, 'scopedtoken', 20, { kind: 'quote' })).toEqual(first)
    } finally {
      db.run('ALTER TABLE fts_notes_scoped_off RENAME TO fts_notes')
    }
  })
})
