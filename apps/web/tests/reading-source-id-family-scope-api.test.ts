import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reading-id-family-')), 's.db')

let owner: TestOwner
let foreignKey = ''
let sourceId = 0
let BOOK: typeof import('../src/server/handlers/reading/book/route')
let PAGE: typeof import('../src/server/handlers/reading/page/route')
let POSITION: typeof import('../src/server/handlers/reading/position/route')
let SEARCH: typeof import('../src/server/handlers/reading/search/route')
let LITERATURE_NOTE: typeof import('../src/server/handlers/reading/[id]/literature-note/route')

const ctx = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) })

const asForeignKey = (path: string, init: RequestInit = {}) =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(foreignKey), ...(init.headers as Record<string, string>) },
  })

const body = (value: unknown, method: string): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(value),
})

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  const foreignWorkspace = db.createWorkspace({
    name: 'Other workspace',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  foreignKey = db.apiKeysRepo.createApiKey({
    workspaceId: foreignWorkspace,
    principalId: owner.actorId,
    label: 'source-id scope regression',
    scopes: ['page:read', 'page:write'],
  }).value

  sourceId = db.createSource({
    kind: 'epub',
    title: 'Private local book',
    content: 'A local source the pinned key cannot reach.',
  }).id
  db.storeBook({
    sourceId,
    detectedDirection: 'ltr',
    chapters: [{ id: 'chapter-1', title: 'Chapter', markdown: 'A chapter body.' }],
  })
  db.storeBookPages({
    sourceId,
    pages: [{ href: 'page.jpg', mediaType: 'image/jpeg', bytes: new Uint8Array([1, 2, 3]) }],
  })
  const literatureNotes = await import('@learning-hub/db/repos/literature-note')
  literatureNotes.createLiteratureNoteForSource(sourceId, { insertHighlights: false })

  BOOK = await import('../src/server/handlers/reading/book/route')
  PAGE = await import('../src/server/handlers/reading/page/route')
  POSITION = await import('../src/server/handlers/reading/position/route')
  SEARCH = await import('../src/server/handlers/reading/search/route')
  LITERATURE_NOTE = await import('../src/server/handlers/reading/[id]/literature-note/route')
})

describe('reading routes bind caller-supplied source ids to the caller workspace', () => {
  it('refuses a book read before returning its details', async () => {
    const response = await BOOK.GET(asForeignKey(`/api/reading/${sourceId}/book`), ctx(sourceId))
    expect(response.status).toBe(404)
    expect(((await response.json()) as { code?: string }).code).toBe('not_found')
  })

  it('refuses a book direction write without changing the book', async () => {
    const db = await import('@learning-hub/db')
    const before = db.getBook(sourceId)
    const response = await BOOK.PATCH(
      asForeignKey(`/api/reading/${sourceId}/book`, body({ direction: 'rtl' }, 'PATCH')),
      ctx(sourceId),
    )
    expect(response.status).toBe(404)
    expect(db.getBook(sourceId)?.book.direction).toBe(before?.book.direction)
  })

  it('refuses a position write without creating a position', async () => {
    const db = await import('@learning-hub/db')
    const response = await POSITION.PUT(
      asForeignKey(
        `/api/reading/${sourceId}/position`,
        body({ ordinal: 0, charOffset: 0 }, 'PUT'),
      ),
      ctx(sourceId),
    )
    expect(response.status).toBe(404)
    expect(db.getReadingPosition(sourceId)).toBeNull()
  })

  it('refuses book search rather than returning another workspace book', async () => {
    const response = await SEARCH.GET(
      asForeignKey(`/api/reading/${sourceId}/search?q=chapter`),
      ctx(sourceId),
    )
    expect(response.status).toBe(404)
    expect(((await response.json()) as { code?: string }).code).toBe('not_found')
  })

  it('keeps page bytes behind the existing reader capability gate', async () => {
    const response = await PAGE.GET(
      asForeignKey(`/api/reading/${sourceId}/page/0`),
      { params: Promise.resolve({ id: String(sourceId), ordinal: '0' }) },
    )
    expect(response.status).toBe(403)
    expect(((await response.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('refuses literature-note reads and writes before returning or creating a note', async () => {
    const notes = await import('@learning-hub/db/repos/literature-note')
    const before = notes.literatureNoteForSource(sourceId)
    const read = await LITERATURE_NOTE.GET(
      asForeignKey(`/api/reading/${sourceId}/literature-note`),
      ctx(sourceId),
    )
    expect(read.status).toBe(403)
    expect(((await read.json()) as { code?: string }).code).toBe('capability_missing')

    const write = await LITERATURE_NOTE.POST(
      asForeignKey(
        `/api/reading/${sourceId}/literature-note`,
        body({ format: 'apa' }, 'POST'),
      ),
      ctx(sourceId),
    )
    expect(write.status).toBe(404)
    expect(notes.literatureNoteForSource(sourceId)?.id).toBe(before?.id)
  })
})
