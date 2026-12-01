/**
 * Parsed (operator) search over the same index (spec 04.02 PGS-041): phrases
 * stay phrases, exclusions become FTS5 NOT, `kind:` narrows the index, and
 * filters the index cannot answer are reported instead of ignored.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { initDb, notes, searchAll, searchAllParsed, setDb, type LearningHubDB } from '../src/index'
import { parseOperatorQuery, toParsedQuery } from '@learning-hub/core/search/query-parser'

let db: LearningHubDB
let tmp: string

const parsed = (q: string) => toParsedQuery(parseOperatorQuery(q))

beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'lh-search-parsed-'))
  db = await initDb({ path: join(tmp, 'search-parsed.db') })
  setDb(db)
  db.insert(notes)
    .values([
      { title: 'Spaced repetition deck plan', content: 'Arabic verbs and retrieval practice' },
      { title: 'Weekly review ritual', content: 'Notebook and a walk' },
      { title: 'Arabic verbs drill', content: 'Daily ten minutes' },
    ])
    .run()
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
    const plain = searchAll(db, 'arabic verbs', 24)
    const viaParsed = searchAllParsed(db, parsed('arabic verbs'), 24)
    expect(viaParsed.hits.map((h) => h.title).sort()).toEqual(plain.hits.map((h) => h.title).sort())
    expect(viaParsed.unsupported).toEqual([])
  })

  it('keeps a quoted phrase as a phrase', () => {
    const hit = searchAllParsed(db, parsed('"spaced repetition"'), 24)
    expect(hit.hits.map((h) => h.title)).toContain('Spaced repetition deck plan')
    // The phrase does not match when its words are not adjacent.
    expect(searchAllParsed(db, parsed('"repetition spaced"'), 24).hits).toEqual([])
  })

  it('excludes rows with a leading minus', () => {
    const hits = searchAllParsed(db, parsed('arabic -drill'), 24)
    expect(hits.hits.map((h) => h.title)).toEqual(['Spaced repetition deck plan'])
  })

  it('narrows by kind', () => {
    const hits = searchAllParsed(db, parsed('arabic kind:note'), 24)
    expect(hits.hits.every((h) => h.kind === 'note')).toBe(true)
    expect(hits.hits.length).toBeGreaterThan(0)
  })

  it('reports filters this index cannot answer', () => {
    const hits = searchAllParsed(db, parsed('arabic tag:bio before:2026-01-01'), 24, {
      extraUnsupported: ['path:Courses/'],
    })
    expect(hits.unsupported).toEqual(
      expect.arrayContaining(['tag:bio', 'before:2026-01-01', 'path:Courses/']),
    )
    // The text part still runs.
    expect(hits.hits.length).toBeGreaterThan(0)
  })

  it('returns nothing for an empty text query with no match expression', () => {
    expect(searchAllParsed(db, parsed(''), 24)).toEqual({
      hits: [],
      mode: 'fts5',
      unsupported: [],
    })
  })
})
