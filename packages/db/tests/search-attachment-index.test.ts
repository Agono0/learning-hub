/**
 * Searching inside an attachment (COL-120, COL-122): a page that embeds a Word document or a
 * plain-text file is found by a word written inside that file, both in the learner's note search
 * and in the shared search index. An image contributes nothing, and a row goes away when the file
 * does.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { beforeAll, describe, expect, it } from 'vitest'
import { embedMarkdown } from '@learning-hub/core/vault/embeds'
import { readPageBlocks } from '../src/repos/blocks'
import { searchStoredNotes } from '../src/repos/note-system'
import { createStoredPage } from '../src/repos/pages'
import { readPageIndex, reindexPage, searchIndex } from '../src/repos/search-index'
import { deleteWorkspaceFile, storeWorkspaceFile } from '../src/repos/vault'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: Awaited<ReturnType<typeof import('../src/index').initDb>>
let workspaceId: string

beforeAll(async () => {
  const { initDb } = await import('../src/index')
  db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'attachment-search-')), 'db.sqlite'),
  })
  workspaceId = createPageWorkspace('Attachments', db).id
})

/** A .docx is a ZIP holding `word/document.xml`; that is all the reader needs. */
function docx(paragraphs: string[]): Uint8Array {
  const body = paragraphs.map((p) => `<w:p><w:r><w:t>${p}</w:t></w:r></w:p>`).join('')
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    `<w:body>${body}</w:body></w:document>`
  return zipSync({ 'word/document.xml': strToU8(xml) })
}

/** A page whose body carries the file and nothing about what is inside it. */
function pageEmbedding(fileId: string, alt: string): string {
  return createStoredPage({
    workspaceId,
    title: `Week 3 ${Math.random()}`,
    markdown: `Reading notes for week 3.\n\n${embedMarkdown(fileId, alt)}`,
  }).id
}

/** The text of the page's own blocks, which is what a search saw before this change. */
function bodyText(pageId: string): string {
  return readPageBlocks(pageId, db)
    .filter((block) => block.deletedAt === null)
    .map((block) => block.text.map((run) => run.t).join(''))
    .join('\n')
}

describe('the learner search', () => {
  it('finds a page by a word written inside the Word document it embeds', () => {
    const file = storeWorkspaceFile(
      workspaceId,
      {
        name: 'week-3-handout.docx',
        bytes: docx(['The mitochondrion is the powerhouse of the cell.']),
      },
      db,
    )
    const pageId = pageEmbedding(file.id, 'handout')
    // The word is nowhere in the page body: the hit can only come from inside the file.
    expect(bodyText(pageId)).not.toContain('powerhouse')
    const found = searchStoredNotes(workspaceId, 'powerhouse', {}, db)
    expect(found.hits.map((hit) => hit.id)).toEqual([pageId])
    expect(found.hits[0]?.snippet).toContain('powerhouse')
    // A word in neither the body nor the file still finds nothing.
    expect(searchStoredNotes(workspaceId, 'glycolysis', {}, db).hits).toEqual([])
  })

  it('finds a page by a word inside a plain-text attachment', () => {
    const file = storeWorkspaceFile(
      workspaceId,
      { name: 'vocab.csv', bytes: strToU8('term,meaning\nanabolism,build up\n') },
      db,
    )
    const pageId = pageEmbedding(file.id, 'vocab')
    expect(searchStoredNotes(workspaceId, 'anabolism', {}, db).hits.map((hit) => hit.id)).toEqual([
      pageId,
    ])
  })
})

describe('the shared search index', () => {
  it('writes an attachment row keyed by the block that shows the file', () => {
    const file = storeWorkspaceFile(
      workspaceId,
      { name: 'lecture.docx', bytes: docx(['Oxidative phosphorylation happens in the cristae.']) },
      db,
    )
    const pageId = pageEmbedding(file.id, 'lecture')
    expect(reindexPage({ pageId, workspaceId, nowMs: 1_000 }, db).ok).toBe(true)

    const rows = readPageIndex({ pageId }, db).filter((row) => row.kind === 'attachment')
    expect(rows).toHaveLength(1)
    expect(rows[0]?.text).toContain('cristae')
    // The file name travels with the text, so a page can also be found by what it carries.
    expect(rows[0]?.text).toContain('lecture.docx')
    const embed = readPageBlocks(pageId, db).find(
      (block) => block.deletedAt === null && typeof block.props?.src === 'string',
    )
    expect(rows[0]?.blockId).toBe(embed?.id)

    const hits = searchIndex({ workspaceId, query: 'cristae' }, db)
    expect(hits.map((hit) => hit.kind)).toEqual(['attachment'])
    expect(hits[0]?.pageId).toBe(pageId)
  })

  it('adds no row for an attachment whose bytes are not text', () => {
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13])
    const file = storeWorkspaceFile(workspaceId, { name: 'diagram.png', bytes: png }, db)
    const pageId = pageEmbedding(file.id, 'diagram')
    reindexPage({ pageId, workspaceId, nowMs: 1_000 }, db)
    expect(readPageIndex({ pageId }, db).filter((row) => row.kind === 'attachment')).toEqual([])
  })

  it('drops the row when the file is deleted from the vault', () => {
    const file = storeWorkspaceFile(
      workspaceId,
      { name: 'old-notes.txt', bytes: strToU8('The Golgi apparatus packs proteins.') },
      db,
    )
    const pageId = pageEmbedding(file.id, 'old notes')
    reindexPage({ pageId, workspaceId, nowMs: 1_000 }, db)
    expect(readPageIndex({ pageId }, db).some((row) => row.kind === 'attachment')).toBe(true)
    expect(deleteWorkspaceFile(file.id, workspaceId, db)).toBe(true)
    reindexPage({ pageId, workspaceId, nowMs: 2_000 }, db)
    expect(readPageIndex({ pageId }, db).filter((row) => row.kind === 'attachment')).toEqual([])
  })
})
