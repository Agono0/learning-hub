/** Literature notes and their quote insertion follow the workspace of the source they cite. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-literature-note-ws-')), 'r.db')

let owner: TestOwner
let memberA: TestMember
let sourceA: number
let sourceB: number
let noteIdB: number
let db: typeof import('@learning-hub/db')
let noteRepo: typeof import('@learning-hub/db/repos/notes')
let SOURCE_NOTE: typeof import('../src/server/handlers/reading/[id]/literature-note/route')
let NOTE_QUOTES: typeof import('../src/server/handlers/reading/notes/[noteId]/quotes/route')

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
const noteCtx = (noteId: number) => ({ params: Promise.resolve({ noteId: String(noteId) }) })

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
  // The other side of the workspace boundary is a second person's session, not a key. This route is
  // a member-facing page and refuses keys outright ("This route does not accept keys",
  // key_route_ungated) because its seam never names a capability; a key fixture here was asserting a
  // capability the route never granted. This person is seated in A and not in B, which is exactly
  // what the cases below need to tell apart.
  memberA = await makeTestMember({ workspaceId: workspaceA })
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
    owner.request(`/api/reading/${sourceB}/literature-note`),
    ctx(sourceB),
  )
  expect(own.status).toBe(200)
  expect((await own.json()).note).toMatchObject({
    id: noteIdB,
    title: 'Literature note — B source',
  })

  const foreign = await SOURCE_NOTE.GET(
    memberA.request(`/api/reading/${sourceB}/literature-note`),
    ctx(sourceB),
  )
  expect(foreign.status).toBe(404)

  const created = await SOURCE_NOTE.POST(
    owner.request(`/api/reading/${sourceA}/literature-note`, {
      method: 'POST',
      json: { insertHighlights: false },
    }),
    ctx(sourceA),
  )
  expect(created.status).toBe(201)
  const foreignCreate = await SOURCE_NOTE.POST(
    memberA.request(`/api/reading/${sourceB}/literature-note`, { method: 'POST', json: {} }),
    ctx(sourceB),
  )
  expect(foreignCreate.status).toBe(404)
  expect(
    db.literatureNoteRepo.literatureNoteForSource(sourceB, { workspaceId: 'local' }),
  ).toBeNull()
})

it('does not insert another workspace source highlights into its literature note', async () => {
  const foreign = await NOTE_QUOTES.POST(
    memberA.request(`/api/reading/notes/${noteIdB}/quotes`, { method: 'POST', json: {} }),
    noteCtx(noteIdB),
  )
  expect(foreign.status).toBe(404)
  expect(noteRepo.getNoteDetail(noteIdB)?.note.content).not.toContain('A kept quote from B')

  const own = await NOTE_QUOTES.POST(
    owner.request(`/api/reading/notes/${noteIdB}/quotes`, { method: 'POST', json: {} }),
    noteCtx(noteIdB),
  )
  expect(own.status).toBe(200)
  expect(noteRepo.getNoteDetail(noteIdB)?.note.content).toContain('A kept quote from B')
})
