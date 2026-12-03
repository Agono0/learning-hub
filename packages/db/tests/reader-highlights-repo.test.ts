/** Migration 387 and the reader highlights repository (spec 18/03 ANN-001, ANN-002). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { readerHighlightsMigration } from '../src/migrations/387-reader-highlights'
import { getRawDb, initDb, readerHighlightsRepo, setDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const now = new Date('2026-12-01T09:00:00Z')
const later = (s: number) => new Date(now.getTime() + s * 1000)
const block = 'Reading is a conversation. Reading is a conversation with a book.'
const base = {
  sourceId: 7,
  blockPath: 'p1',
  blockText: block,
  color: 'yellow' as const,
  authorId: 'u1',
}
const make = (key: string, start: number, end: number, extra: Record<string, unknown> = {}) =>
  readerHighlightsRepo.createHighlight({ ...base, key, start, end, ...extra }, { now })

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'hl-')), 'db.sqlite') })
  setDb(db)
  readerHighlightsMigration.up(createMigrationContext(getRawDb()))
  // Idempotent: a second run changes nothing and does not throw.
  readerHighlightsMigration.up(createMigrationContext(getRawDb()))
})

describe('creating and listing', () => {
  it('stores a highlight with its quote and range', () => {
    const r = make('h1', 0, 7, { note: '  worth a reread  ', page: 3 })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.created).toBe(true)
    expect(r.highlight.quote).toBe('Reading')
    expect(r.highlight.note).toBe('worth a reread')
    expect(r.highlight.page).toBe(3)
    expect(r.highlight.status).toBe('ok')
    expect(r.highlight.color).toBe('yellow')
    expect(readerHighlightsRepo.listHighlights(7)).toHaveLength(1)
  })

  it('refuses a short or impossible selection', () => {
    expect(make('h1', 0, 2)).toEqual({ ok: false, error: 'too-short' })
    expect(make('h2', 5, 5)).toEqual({ ok: false, error: 'bad-range' })
    expect(make('h3', 0, block.length + 5)).toEqual({ ok: false, error: 'bad-range' })
    expect(readerHighlightsRepo.listHighlights(7)).toHaveLength(0)
  })

  it('refuses an oversized note', () => {
    expect(make('h1', 0, 7, { note: 'x'.repeat(10001) })).toEqual({
      ok: false,
      error: 'note-too-long',
    })
  })

  it('is a no-op when the same key arrives twice', () => {
    const first = make('h1', 0, 7)
    const again = make('h1', 0, 7)
    expect(first.ok && first.created).toBe(true)
    expect(again.ok && again.created).toBe(false)
    expect(readerHighlightsRepo.listHighlights(7)).toHaveLength(1)
  })

  it('lists page order then block order and hides other sources', () => {
    make('h1', 0, 7, { page: 2 })
    make('h2', 20, 30, { page: 1 })
    make('h3', 40, 47, { page: 1 })
    readerHighlightsRepo.createHighlight(
      { ...base, sourceId: 8, key: 'h9', start: 0, end: 7 },
      { now },
    )
    expect(readerHighlightsRepo.listHighlights(7).map((h) => h.key)).toEqual(['h2', 'h3', 'h1'])
    expect(readerHighlightsRepo.listHighlights(8).map((h) => h.key)).toEqual(['h9'])
  })
})

describe('merging overlapping highlights', () => {
  it('merges an overlapping highlight into the earlier one and keeps both notes', () => {
    make('h1', 0, 7, { note: 'first' })
    const r = make('h2', 5, 20, { note: 'second', color: 'green' })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.created).toBe(false)
    expect(r.merged).toEqual([])
    expect(r.highlight.key).toBe('h1')
    expect(r.highlight.quote).toBe(block.slice(0, 20))
    expect(r.highlight.note).toBe('first\nsecond')
    expect(r.highlight.color).toBe('green')
    expect(readerHighlightsRepo.listHighlights(7)).toHaveLength(1)
  })

  it('folds three overlapping highlights into the earliest and tombstones the rest', () => {
    make('h1', 0, 7)
    make('h2', 5, 15)
    const r = make('h3', 12, 30)
    expect(r.ok && r.highlight.key).toBe('h1')
    expect(r.ok && r.highlight.quote).toBe(block.slice(0, 30))
    expect(readerHighlightsRepo.listHighlights(7)).toHaveLength(1)
    // The tombstoned keys stay unknown to update and remove.
    expect(readerHighlightsRepo.updateHighlight('h2', { note: 'x' })).toBeNull()
    expect(readerHighlightsRepo.removeHighlight('h3')).toBe(false)
  })

  it('leaves touching and separate highlights alone', () => {
    make('h1', 0, 7)
    make('h2', 7, 15)
    make('h3', 20, 28)
    expect(readerHighlightsRepo.listHighlights(7).map((h) => h.key)).toEqual(['h1', 'h2', 'h3'])
  })

  it('does not merge across blocks', () => {
    make('h1', 0, 7)
    const r = make('h2', 0, 7, { blockPath: 'p2' })
    expect(r.ok && r.created).toBe(true)
    expect(readerHighlightsRepo.listHighlights(7)).toHaveLength(2)
  })
})

describe('updating and removing', () => {
  it('changes color and note, and clears the note', () => {
    make('h1', 0, 7, { note: 'keep' })
    const next = readerHighlightsRepo.updateHighlight('h1', { color: 'blue' }, { now: later(5) })
    expect(next?.color).toBe('blue')
    expect(next?.note).toBe('keep')
    expect(next?.updatedAt).toBe(later(5).toISOString())
    expect(readerHighlightsRepo.updateHighlight('h1', { note: null })?.note).toBeNull()
    expect(readerHighlightsRepo.updateHighlight('nope', { color: 'pink' })).toBeNull()
  })

  it('removes once, then reports the key as gone', () => {
    make('h1', 0, 7)
    expect(readerHighlightsRepo.removeHighlight('h1', { now: later(1) })).toBe(true)
    expect(readerHighlightsRepo.listHighlights(7)).toHaveLength(0)
    expect(readerHighlightsRepo.removeHighlight('h1')).toBe(false)
  })

  it('lets the same key come back after removal', () => {
    make('h1', 0, 7)
    readerHighlightsRepo.removeHighlight('h1')
    const again = make('h1', 0, 7)
    expect(again.ok && again.created).toBe(false)
    expect(readerHighlightsRepo.listHighlights(7)).toHaveLength(0)
  })
})

describe('resolution against the current blocks', () => {
  it('reports each highlight as ok, moved, ambiguous or detached', () => {
    // "fox" sat at offset 6; the new text holds it at 3 and 9, equally near, with no context to choose by.
    make('h1', 6, 9, { blockText: 'xxxxxxfox' })
    make('h2', 60, 64) // "book", gone from the new text
    const resolved = readerHighlightsRepo.resolveSource(7, [{ path: 'p1', text: 'AB fox & fox' }])
    expect(resolved.map((r) => r.status)).toEqual(['ambiguous', 'detached'])
    const empty = readerHighlightsRepo.resolveSource(7, [{ path: 'p1', text: 'Rewritten.' }])
    expect(empty.map((r) => r.status)).toEqual(['detached', 'detached'])
  })

  it('reports ok when the block still holds the quote', () => {
    make('h1', 60, 64) // "book"
    const r = readerHighlightsRepo.resolveSource(7, [{ path: 'p1', text: block }])
    expect(r[0]?.status).toBe('ok')
    expect(r[0]?.key).toBe('h1')
  })
})
