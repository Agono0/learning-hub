/**
 * Parsed (operator) search over the same index (spec 04.02 PGS-041): phrases
 * stay phrases, exclusions become FTS5 NOT, `kind:` narrows the index, and
 * the column filters (tag, source, before, after, has:link/highlight) narrow
 * per kind from that table's real columns. Filters a kind cannot answer are
 * disclosed, never silently dropped.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  initDb,
  notes,
  cards,
  decks,
  sources,
  highlights,
  searchAll,
  searchAllParsed,
  APPLIED_EXTRA_FILTERS,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { parseOperatorQuery, toParsedQuery } from '@learning-hub/core/search/query-parser'

let db: LearningHubDB
let tmp: string

const parsed = (q: string) => toParsedQuery(parseOperatorQuery(q))
const NOW = Date.parse('2026-07-15T00:00:00.000Z')
// Same extraction the route performs for QRY-002 extra operators.
const appliedExtras = (q: string) =>
  parseOperatorQuery(q)
    .ast.groups.flatMap((group) => group.terms)
    .filter(
      (term) =>
        term.type === 'operator' &&
        (APPLIED_EXTRA_FILTERS as readonly string[]).includes((term as { name: string }).name),
    )
    .map((term) => {
      const op = term as { name: string; value: string; negated: boolean }
      return { key: op.name, value: op.value, negated: op.negated }
    })
const titles = (q: string) =>
  searchAllParsed(db, parsed(q), 24, { now: NOW, extraFilters: appliedExtras(q) })
    .hits.map((h) => h.title)
    .sort()

const OLD = '2026-01-01T09:00:00.000Z'
const NEW = '2026-07-01T09:00:00.000Z'

beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'lh-search-parsed-'))
  db = await initDb({ path: join(tmp, 'search-parsed.db') })
  setDb(db)

  db.insert(notes)
    .values([
      {
        title: 'Old linked note',
        content: 'verbs with a [reference](https://example.com) inside',
        createdAt: OLD,
      },
      { title: 'New plain note', content: 'verbs without any link', createdAt: NEW },
    ])
    .run()

  const [deck] = await db.insert(decks).values({ name: 'filters-deck' }).returning()
  const card = (tags: string[], source: string, front: string, due: string) => ({
    deckId: deck.id,
    type: 'basic' as const,
    due,
    content: { basic: { front, back: 'back' } },
    tags,
    source,
  })
  const inserted = await db
    .insert(cards)
    .values([
      card(['bio'], 'pdf', 'verbs biology card', '2026-06-20T00:00:00.000Z'),
      card(['bio/cells'], 'pdf', 'verbs cells card', '2027-01-01T00:00:00.000Z'),
      card(['art'], 'manual', 'verbs art card', NEW),
    ])
    .returning()

  const [source] = await db
    .insert(sources)
    .values({ kind: 'article', title: 'verbs reading source', content: 'reading about verbs' })
    .returning()
  await db
    .insert(highlights)
    .values({ sourceId: source.id, text: 'a highlight', cardId: inserted[0].id })
})

afterAll(() => {
  try {
    ;(db as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

describe('searchAllParsed', () => {
  it('finds the same rows a plain query does when there are no operators', () => {
    const plain = searchAll(db, 'verbs', 24)
    const viaParsed = searchAllParsed(db, parsed('verbs'), 24)
    expect(viaParsed.hits.map((h) => h.title).sort()).toEqual(plain.hits.map((h) => h.title).sort())
    expect(viaParsed.unsupported).toEqual([])
  })

  it('keeps a quoted phrase as a phrase', () => {
    const hits = searchAllParsed(db, parsed('"verbs without"'), 24)
    expect(hits.hits.map((h) => h.title)).toEqual(['New plain note'])
    expect(searchAllParsed(db, parsed('"without verbs"'), 24).hits).toEqual([])
  })

  it('excludes rows with a leading minus', () => {
    expect(titles('verbs -drill')).toContain('Old linked note')
    expect(titles('verbs -linked')).not.toContain('Old linked note')
  })

  it('narrows by kind', () => {
    const hits = searchAllParsed(db, parsed('verbs kind:note'), 24)
    expect(hits.hits.every((h) => h.kind === 'note')).toBe(true)
    expect(hits.hits.length).toBeGreaterThan(0)
  })

  it('tag: narrows to the exact tag and its descendants', () => {
    expect(titles('verbs tag:bio')).toEqual(['verbs biology card', 'verbs cells card'])
    expect(titles('verbs tag:#bio')).toEqual(['verbs biology card', 'verbs cells card'])
    expect(titles('verbs tag:art')).toEqual(['verbs art card'])
    expect(titles('verbs tag:bio kind:card')).toEqual(['verbs biology card', 'verbs cells card'])
  })

  it('source: narrows to the matching origin', () => {
    expect(titles('verbs source:pdf')).toEqual(['verbs biology card', 'verbs cells card'])
    expect(titles('verbs source:manual')).toEqual(['verbs art card'])
  })

  it('before: and after: narrow by created_at, end-exclusive and start-inclusive', () => {
    expect(titles('verbs kind:note after:2026-06-01')).toEqual(['New plain note'])
    expect(titles('verbs kind:note before:2026-06-01')).toEqual(['Old linked note'])
  })

  it('has:link narrows to rows whose text links out', () => {
    expect(titles('verbs kind:note has:link')).toEqual(['Old linked note'])
  })

  it('has:highlight narrows to cards a highlight points at', () => {
    expect(titles('verbs has:highlight kind:card')).toEqual(['verbs biology card'])
  })

  it('reports a filter no kind can answer as unsupported', () => {
    const hits = searchAllParsed(db, parsed('verbs has:file'), 24)
    expect(hits.unsupported).toContain('has:file')
  })

  it('discloses the kinds a partial filter excluded', () => {
    const hits = searchAllParsed(db, parsed('verbs tag:bio'), 24)
    expect(hits.unsupported.some((u) => u.startsWith('tag:bio (no data on:'))).toBe(true)
    expect(hits.unsupported.find((u) => u.startsWith('tag:bio'))).toContain('note')
  })

  it('passes through extra unsupported filters from the caller', () => {
    const hits = searchAllParsed(db, parsed('verbs'), 24, {
      extraUnsupported: ['path:Courses/'],
    })
    expect(hits.unsupported).toContain('path:Courses/')
  })

  it('title: narrows on the display title of every kind', () => {
    expect(titles('verbs title:biology')).toEqual(['verbs biology card'])
    expect(titles('verbs title:note')).toEqual(['New plain note', 'Old linked note'])
  })

  it('-title: excludes by title', () => {
    expect(titles('verbs kind:card -title:art')).toEqual(['verbs biology card', 'verbs cells card'])
  })

  it('created: narrows by created_at with comparisons and relative windows', () => {
    expect(titles('verbs kind:note created:>2026-06-01')).toEqual(['New plain note'])
    expect(titles('verbs kind:note created:2026-01-01')).toEqual(['Old linked note'])
    // NOW is pinned to 2026-07-15: the last week holds no note.
    expect(titles('verbs kind:note created:<7d')).toEqual([])
    expect(titles('verbs kind:note created:<200d')).toEqual(['New plain note', 'Old linked note'])
  })

  it('due: narrows cards by their FSRS due date', () => {
    expect(titles('verbs kind:card due:<30d')).toEqual(['verbs art card', 'verbs biology card'])
    expect(titles('verbs kind:card due:>150d')).toEqual(['verbs cells card'])
  })

  it('returns nothing for an empty query', () => {
    expect(searchAllParsed(db, parsed(''), 24)).toEqual({
      hits: [],
      mode: 'fts5',
      unsupported: [],
    })
  })
})
