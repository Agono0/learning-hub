/**
 * The stored length of a source body (#5806).
 *
 * The shelf used to receive every document body so the client could count its words. The count now
 * lives beside the text - `sources.word_count`, added and backfilled by migration 762, which is on
 * main - and is written wherever the body is written. These cases hold the two halves this branch
 * carries: the count is kept where the body is written, and the shelf projection reads the count
 * without the body. The migration's own cases belong to 762 and are not repeated here.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { countWords } from '@learning-hub/core/word-count'
import { initDb } from '../src/index'
import { createSource, listSourceShelf, updateSource } from '../src/repos/reading'

const fresh = () => initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-source-words-')), 'w.db') })

const SENTENCE = 'The river carried the light downstream and the reader followed it to the end. '
const BODY = SENTENCE.repeat(50)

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
    const updated = updateSource(
      created.id,
      { content: shorter },
      { db, workspaceId: created.workspaceId },
    )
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
