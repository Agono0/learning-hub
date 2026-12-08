/**
 * A vector carries the workspace of the row it points at (#8462).
 *
 * `embeddings` was `kind` + `ref_id` and nothing else, so a vector for a card in one workspace and a
 * vector for a card in another were the same shape of row: the store action accepted any `refId` the
 * body named and the related action answered any `refId` the body named. The control here is the
 * install's own row - `null` workspace, which every workspace on the install already has - so a
 * predicate that hides everything passes no test in this file, and one that hides nothing fails the
 * cross-workspace assertions.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  embeddings,
  embeddingRefVisible,
  findRelatedEmbeddings,
  getEmbeddingStatus,
  getPendingEmbeddingTexts,
  initDb,
  notes,
  setDb,
  upsertEmbeddings,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-embed-scope-')), 'e.db') })
  setDb(db)
})

beforeEach(() => {
  db.delete(embeddings).run()
  db.delete(notes).run()
})

afterAll(() => {
  try {
    ;(db as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

const addNote = (title: string, workspaceId: string | null) =>
  db
    .insert(notes)
    .values({ title, content: title, workspaceId })
    .returning()
    .all()[0]!.id

describe('embeddings carry the workspace of the row they point at', () => {
  it('stamps the source row workspace and skips a ref that is not there', () => {
    const atlas = addNote('Atlas note', 'ws-atlas')
    const install = addNote('Install note', null)
    const written = upsertEmbeddings([
      { kind: 'note', refId: atlas, vector: [1, 0] },
      { kind: 'note', refId: install, vector: [1, 0.1] },
      { kind: 'note', refId: 999_999, vector: [1, 0.2] },
    ])

    expect(written).toBe(2)
    const rows = db.select().from(embeddings).all()
    expect(rows).toHaveLength(2)
    expect(rows.map((r) => [r.refId, r.workspaceId])).toEqual(
      expect.arrayContaining([
        [atlas, 'ws-atlas'],
        [install, null],
      ]),
    )
  })

  it('answers a related read with the caller own rows and the install ones, never another workspace', () => {
    const a = addNote('Target', 'ws-atlas')
    const b = addNote('Same workspace', 'ws-atlas')
    const other = addNote('Other workspace', 'ws-other')
    const install = addNote('Install content', null)
    upsertEmbeddings([
      { kind: 'note', refId: a, vector: [1, 0] },
      { kind: 'note', refId: b, vector: [0.9, 0.1] },
      { kind: 'note', refId: other, vector: [0.95, 0.05] },
      { kind: 'note', refId: install, vector: [0.8, 0.2] },
    ])

    const scoped = findRelatedEmbeddings('note', a, 6, 0.25, 'ws-atlas')
    expect(scoped.found).toBe(true)
    expect(scoped.hits.map((h) => h.refId).sort((x, y) => x - y)).toEqual([b, install].sort((x, y) => x - y))

    // Unscoped is the old behaviour, kept for the repo's own callers and pinned so the filter above
    // is provably the thing doing the work rather than an empty neighbour list.
    expect(findRelatedEmbeddings('note', a).hits.map((h) => h.refId)).toContain(other)

    // A target in another workspace is not this caller's to read.
    expect(findRelatedEmbeddings('note', other, 6, 0.25, 'ws-atlas')).toEqual({
      found: false,
      hits: [],
    })
  })

  it('hands out pending text for the caller own rows and the install ones only', () => {
    const atlas = addNote('Atlas pending', 'ws-atlas')
    const other = addNote('Other pending', 'ws-other')
    const install = addNote('Install pending', null)

    const scoped = getPendingEmbeddingTexts(['note'], 10, db, 'ws-atlas')
    expect(scoped.map((p) => p.refId).sort((x, y) => x - y)).toEqual(
      [atlas, install].sort((x, y) => x - y),
    )

    const unscoped = getPendingEmbeddingTexts(['note'], 10, db)
    expect(unscoped.map((p) => p.refId).sort((x, y) => x - y)).toEqual(
      [atlas, install, other].sort((x, y) => x - y),
    )
  })

  it('counts coverage for the caller own rows, not the whole install', () => {
    addNote('Atlas one', 'ws-atlas')
    addNote('Other one', 'ws-other')
    addNote('Install one', null)

    const kind = getEmbeddingStatus(db, 'ws-atlas').kinds.find((k) => k.kind === 'note')
    expect(kind).toEqual({ kind: 'note', indexed: 0, total: 2 })
  })

  it('refuses a ref another workspace owns, and admits the install own row', () => {
    const atlas = addNote('Mine', 'ws-atlas')
    const other = addNote('Theirs', 'ws-other')
    const install = addNote('Install', null)

    expect(embeddingRefVisible('note', atlas, 'ws-atlas')).toBe(true)
    expect(embeddingRefVisible('note', install, 'ws-atlas')).toBe(true)
    expect(embeddingRefVisible('note', other, 'ws-atlas')).toBe(false)
    expect(embeddingRefVisible('note', 999_999, 'ws-atlas')).toBe(false)
  })
})
