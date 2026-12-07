/** Literature notes and their quote insertion follow the workspace of the source they cite. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-literature-note-ws-')), 'r.db')

let owner: TestOwner
let keyA: string
let keyB: string
let sourceA: number
let sourceB: number
let noteIdB: number
let db: typeof import('@learning-hub/db')
let noteRepo: typeof import('@learning-hub/db/repos/notes')
let SOURCE_NOTE: typeof import('../src/server/handlers/reading/[id]/literature-note/route')
let NOTE_QUOTES: typeof import('../src/server/handlers/reading/notes/[noteId]/quotes/route')

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
const noteCtx = (noteId: number) => ({ params: Promise.resolve({ noteId: String(noteId) }) })
const keyRequest = (key: string, path: string, init: RequestInit = {}) =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })
const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

beforeAll(async () => {
  db = await import('@learning-hub/db')
  noteRepo = await import('@learning-hub/db/repos/notes')
  owner = await makeTestOwner()
  const workspace = (name: string) =>
    db.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  const workspaceA = workspace('Literature A')
  const workspaceB = workspace('Literature B')
  const key = (workspaceId: string, label: string) =>
    db.apiKeysRepo.createApiKey({
      workspaceId,
      principalId: owner.actorId,
      label,
      scopes: ['page:read', 'page:write'],
    }).value
  keyA = key(workspaceA, 'literature A')
  keyB = key(workspaceB, 'literature B')
  sourceA = db.createSource({ title: 'A source', content: 'A text', workspaceId: workspaceA }).id
  sourceB = db.createSource({ title: 'B source', content: 'B text', workspaceId: workspaceB }).id
  db.createManualHighlight(
    { sourceId: sourceB, text: 'A kept quote from B' },
    { workspaceId: workspaceB },
  )
  const created = db.literatureNoteRepo.createLiteratureNoteForSource(sourceB, {
    workspaceId: workspaceB,
    insertHighlights: false,
  })
  if (!created) throw new Error('failed to create fixture literature note')
  noteIdB = created.noteId
  SOURCE_NOTE = await import('../src/server/handlers/reading/[id]/literature-note/route')
  NOTE_QUOTES = await import('../src/server/handlers/reading/notes/[noteId]/quotes/route')
})

it('only opens and creates the literature note from the source workspace', async () => {
  const own = await SOURCE_NOTE.GET(
    keyRequest(keyB, `/api/reading/${sourceB}/literature-note`),
    ctx(sourceB),
  )
  expect(own.status).toBe(200)
  expect((await own.json()).note).toMatchObject({ id: noteIdB, title: 'Literature note — B source' })

  const foreign = await SOURCE_NOTE.GET(
    keyRequest(keyA, `/api/reading/${sourceB}/literature-note`),
    ctx(sourceB),
  )
  expect(foreign.status).toBe(404)

  const created = await SOURCE_NOTE.POST(
    keyRequest(keyA, `/api/reading/${sourceA}/literature-note`, json({ insertHighlights: false })),
    ctx(sourceA),
  )
  expect(created.status).toBe(201)
  const foreignCreate = await SOURCE_NOTE.POST(
    keyRequest(keyA, `/api/reading/${sourceB}/literature-note`, json({})),
    ctx(sourceB),
  )
  expect(foreignCreate.status).toBe(404)
  expect(
    db.literatureNoteRepo.literatureNoteForSource(sourceB, { workspaceId: 'local' }),
  ).toBeNull()
})

it('does not insert another workspace source highlights into its literature note', async () => {
  const foreign = await NOTE_QUOTES.POST(
    keyRequest(keyA, `/api/reading/notes/${noteIdB}/quotes`, json({})),
    noteCtx(noteIdB),
  )
  expect(foreign.status).toBe(404)
  expect(noteRepo.getNoteDetail(noteIdB)?.note.content).not.toContain('A kept quote from B')

  const own = await NOTE_QUOTES.POST(
    keyRequest(keyB, `/api/reading/notes/${noteIdB}/quotes`, json({})),
    noteCtx(noteIdB),
  )
  expect(own.status).toBe(200)
  expect(noteRepo.getNoteDetail(noteIdB)?.note.content).toContain('A kept quote from B')
})
