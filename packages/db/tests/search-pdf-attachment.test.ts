/**
 * Searching inside an attached PDF (COL-120, COL-122): a page that embeds a PDF with a text layer
 * is found by a word from inside it, in the learner's note search and in the shared search index,
 * and a scanned PDF contributes nothing at all.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strToU8, zlibSync } from 'fflate'
import { beforeAll, describe, expect, it } from 'vitest'
import { embedMarkdown } from '@learning-hub/core/vault/embeds'
import { searchStoredNotes } from '../src/repos/note-system'
import { createStoredPage } from '../src/repos/pages'
import { readPageIndex, reindexPage, searchIndex } from '../src/repos/search-index'
import { storeWorkspaceFile } from '../src/repos/vault'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: Awaited<ReturnType<typeof import('../src/index').initDb>>
let workspaceId: string

beforeAll(async () => {
  const { initDb } = await import('../src/index')
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pdf-search-')), 'db.sqlite') })
  workspaceId = createPageWorkspace('Pdfs', db).id
})

/** A one-page PDF whose content stream is `content`, Flate-compressed unless told otherwise. */
function pdf(content: string, opts: { flate?: boolean; extraObjects?: string } = {}): Uint8Array {
  const body = strToU8(content)
  const stream = opts.flate === false ? body : zlibSync(body)
  const filter = opts.flate === false ? '' : ' /Filter /FlateDecode'
  const head = strToU8(
    '%PDF-1.7\n1 0 obj\n<< /Type /Page /Contents 2 0 R >>\nendobj\n' + (opts.extraObjects ?? ''),
  )
  const open = strToU8(`2 0 obj\n<< /Length ${stream.length}${filter} >>\nstream\n`)
  const close = strToU8('\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n')
  const out = new Uint8Array(head.length + open.length + stream.length + close.length)
  out.set(head, 0)
  out.set(open, head.length)
  out.set(stream, head.length + open.length)
  out.set(close, head.length + open.length + stream.length)
  return out
}

function pageEmbedding(fileId: string, alt: string): string {
  return createStoredPage({
    workspaceId,
    title: `Handout ${Math.random()}`,
    markdown: `Reading for week 4.\n\n${embedMarkdown(fileId, alt)}`,
  }).id
}

describe('an attached PDF with a text layer', () => {
  it('is found by the learner search through a word inside it', () => {
    const file = storeWorkspaceFile(
      workspaceId,
      {
        name: 'week-4-handout.pdf',
        bytes: pdf('BT /F1 12 Tf 72 712 Td (Glycolysis nets two ATP per glucose.) Tj ET'),
      },
      db,
    )
    const pageId = pageEmbedding(file.id, 'handout')
    const found = searchStoredNotes(workspaceId, 'glycolysis', {}, db)
    expect(found.hits.map((hit) => hit.id)).toEqual([pageId])
    expect(found.hits[0]?.snippet.toLowerCase()).toContain('glycolysis')
    // A word that is in neither the body nor the PDF still finds nothing.
    expect(searchStoredNotes(workspaceId, 'chemiosmosis', {}, db).hits).toEqual([])
  })

  it('gets one attachment row in the shared search index', () => {
    const file = storeWorkspaceFile(
      workspaceId,
      {
        name: 'lecture-4.pdf',
        bytes: pdf(
          'BT /F1 12 Tf 72 712 Td (The cristae hold the electron transport chain.) Tj ET',
          {
            flate: true,
          },
        ),
      },
      db,
    )
    const pageId = pageEmbedding(file.id, 'lecture')
    expect(reindexPage({ pageId, workspaceId, nowMs: 1_000 }, db).ok).toBe(true)
    const rows = readPageIndex({ pageId }, db).filter((row) => row.kind === 'attachment')
    expect(rows).toHaveLength(1)
    expect(rows[0]?.text).toContain('cristae')
    expect(rows[0]?.text).toContain('lecture-4.pdf')
    const hits = searchIndex({ workspaceId, query: 'cristae' }, db)
    expect(hits.map((hit) => hit.kind)).toEqual(['attachment'])
    expect(hits[0]?.pageId).toBe(pageId)
  })
})

describe('a scanned PDF', () => {
  it('writes no row and finds nothing, because there is no text to trust', () => {
    const file = storeWorkspaceFile(
      workspaceId,
      {
        name: 'scan.pdf',
        bytes: pdf('q 72 0 0 72 0 0 cm /Im1 Do Q', {
          flate: false,
          extraObjects:
            '3 0 obj\n<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /Filter /DCTDecode /Length 4 >>\nstream\n\ufffd\ufffd\ufffd\ufffd\nendstream\nendobj\n',
        }),
      },
      db,
    )
    const pageId = pageEmbedding(file.id, 'scan')
    expect(reindexPage({ pageId, workspaceId, nowMs: 1_000 }, db).ok).toBe(true)
    expect(readPageIndex({ pageId }, db).filter((row) => row.kind === 'attachment')).toEqual([])
    expect(
      searchIndex({ workspaceId, query: 'glycolysis' }, db).every((hit) => hit.pageId !== pageId),
    ).toBe(true)
  })
})
