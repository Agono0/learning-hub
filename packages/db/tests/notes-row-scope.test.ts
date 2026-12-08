/**
 * A note id from the address answers inside the caller's workspace and nowhere else (#7089).
 *
 * `/api/notes/[id]` takes its id from the path. The capability it asks for says what the caller may
 * do in their own workspace and says nothing about this row, so before this change a note id from
 * another workspace was readable and deletable by anyone holding `content.read` / `content.delete` -
 * an API key pinned to workspace A reached a note in B by naming it.
 *
 * These cases pin the repository seam the route now calls: a row in another workspace answers `null`
 * and deletes nothing, and a row with no workspace - the install's own content, which is what a
 * single-device install has - matches only a null scope rather than matching everything or nothing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createNote,
  deleteNoteInScope,
  getNoteDetail,
  getNoteDetailInScope,
  initDb,
  listNotes,
  listNotesInScope,
  setDb,
  updateNoteInScope,
  type LearningHubDB,
} from '../src/index'
import { createWorkspace } from '../src/repos/workspace-admin'

let db: LearningHubDB
let workspaceA: string
let workspaceB: string

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-notes-row-scope-')), 'n.db') })
  setDb(db)
  const made = (name: string) =>
    createWorkspace(
      { name, creatorId: 'u1', creatorEmail: 'u1@example.test', creatorLanguage: 'en' },
      { db },
    ).workspaceId
  workspaceA = made('Notes A')
  workspaceB = made('Notes B')
})

describe('a note read by an id from the address', () => {
  it('is not found from another workspace', () => {
    const note = createNote({ workspaceId: workspaceB }, { title: 'In B' }, { db })
    expect(getNoteDetailInScope({ workspaceId: workspaceA }, note.note.id, { db })).toBeNull()
    // The control: the same id is readable from the workspace that owns it, so the case above is
    // the scope answering rather than the fixture failing to write the row.
    expect(
      getNoteDetailInScope({ workspaceId: workspaceB }, note.note.id, { db })?.note.title,
    ).toBe('In B')
  })

  it('is still readable by its own id when the caller passes no scope', () => {
    const note = createNote({ workspaceId: workspaceA }, { title: 'In A' }, { db })
    expect(getNoteDetail(note.note.id, { db })?.note.title).toBe('In A')
  })

  it('answers null for a scope of null when the row belongs to a workspace', () => {
    const note = createNote({ workspaceId: workspaceA }, { title: 'Owned' }, { db })
    expect(getNoteDetailInScope({ workspaceId: null }, note.note.id, { db })).toBeNull()
  })

  it('reads the install’s own note under a null scope and not from a workspace', () => {
    const note = createNote({ workspaceId: null }, { title: 'Install content' }, { db })
    expect(getNoteDetailInScope({ workspaceId: null }, note.note.id, { db })?.note.title).toBe(
      'Install content',
    )
    expect(getNoteDetailInScope({ workspaceId: workspaceA }, note.note.id, { db })).toBeNull()
  })
})

describe('a note deleted by an id from the address', () => {
  it('removes nothing from another workspace', () => {
    const note = createNote({ workspaceId: workspaceB }, { title: 'Delete me in B' }, { db })
    expect(deleteNoteInScope({ workspaceId: workspaceA }, note.note.id, { db })).toBe(false)
    // The row is still there: a refusal that removed the note would be the hole with a boolean.
    expect(getNoteDetail(note.note.id, { db })?.note.title).toBe('Delete me in B')
  })

  it('removes the note from the workspace that owns it', () => {
    const note = createNote({ workspaceId: workspaceB }, { title: 'Delete me properly' }, { db })
    expect(deleteNoteInScope({ workspaceId: workspaceB }, note.note.id, { db })).toBe(true)
    expect(getNoteDetail(note.note.id, { db })).toBeNull()
  })

  it('removes the install’s own note under a null scope', () => {
    const note = createNote({ workspaceId: null }, { title: 'Install delete' }, { db })
    expect(deleteNoteInScope({ workspaceId: null }, note.note.id, { db })).toBe(true)
    expect(getNoteDetail(note.note.id, { db })).toBeNull()
  })
})

describe('a note patched by an id from the address', () => {
  it('changes nothing from another workspace', () => {
    const note = createNote(
      { workspaceId: workspaceB },
      { title: 'Patch me in B', content: 'B' },
      { db },
    )
    const res = updateNoteInScope(
      { workspaceId: workspaceA },
      note.note.id,
      { title: 'taken' },
      { db },
    )
    expect(res.note).toBeNull()
    // The row is untouched: a patch that answered null and wrote anyway would be the hole wearing a
    // refusal, and the unscoped `updateNote` it delegates to does write.
    expect(getNoteDetail(note.note.id, { db })?.note.title).toBe('Patch me in B')
  })

  it('patches the note from the workspace that owns it', () => {
    const note = createNote({ workspaceId: workspaceB }, { title: 'Patch me properly' }, { db })
    const res = updateNoteInScope(
      { workspaceId: workspaceB },
      note.note.id,
      { title: 'patched' },
      { db },
    )
    expect(res.note?.title).toBe('patched')
    expect(getNoteDetail(note.note.id, { db })?.note.title).toBe('patched')
  })
})

describe('a wikilink resolved while writing a note', () => {
  it('does not reach a title that exists only in another workspace', () => {
    const inB = createNote({ workspaceId: workspaceB }, { title: 'Cross title' }, { db })
    const inA = createNote(
      { workspaceId: workspaceA },
      { title: 'Linker in A', content: 'see [[Cross title]]' },
      { db },
    )
    // Neither the returned links nor the stored edge may name a row this workspace cannot open: a
    // link written to B's note is the cross-workspace read with a graph edge on top.
    expect(inA.links).toEqual([])
    expect(getNoteDetail(inA.note.id, { db })?.links).toEqual([])
    expect(getNoteDetail(inB.note.id, { db })?.links).toEqual([])
  })

  it('links a title that exists in the writer’s own workspace', () => {
    // The control: the case above is the scope answering, not wikilink parsing having stopped.
    const sibling = createNote({ workspaceId: workspaceA }, { title: 'A sibling' }, { db })
    const linker = createNote(
      { workspaceId: workspaceA },
      { title: 'Linker in A again', content: 'see [[A sibling]]' },
      { db },
    )
    expect(linker.links).toEqual([{ target: 'A sibling', noteId: sibling.note.id }])
  })

  it('does not link a title from another workspace when a patch rewrites the body', () => {
    const inB = createNote({ workspaceId: workspaceB }, { title: 'Cross title on patch' }, { db })
    const inA = createNote({ workspaceId: workspaceA }, { title: 'Patched linker' }, { db })
    const res = updateNoteInScope(
      { workspaceId: workspaceA },
      inA.note.id,
      { content: 'now see [[Cross title on patch]]' },
      { db },
    )
    expect(res.linksCreated).toEqual([])
    expect(getNoteDetail(inA.note.id, { db })?.links).toEqual([])
    expect(getNoteDetail(inB.note.id, { db })?.links).toEqual([])
  })

  it('links a title from its own workspace when a patch rewrites the body', () => {
    const sibling = createNote({ workspaceId: workspaceA }, { title: 'A sibling on patch' }, { db })
    const linker = createNote({ workspaceId: workspaceA }, { title: 'Patched linker 2' }, { db })
    const res = updateNoteInScope(
      { workspaceId: workspaceA },
      linker.note.id,
      { content: 'now see [[A sibling on patch]]' },
      { db },
    )
    expect(res.linksCreated).toEqual([sibling.note.id])
  })
})

describe('the note list', () => {
  it('lists one workspace and not the others', () => {
    createNote({ workspaceId: workspaceA }, { title: 'Listed in A' }, { db })
    createNote({ workspaceId: workspaceB }, { title: 'Listed in B' }, { db })
    const titles = listNotesInScope({ workspaceId: workspaceA }, { db }).map((n) => n.title)
    expect(titles).toContain('Listed in A')
    expect(titles).not.toContain('Listed in B')
  })

  it('lists the install’s own notes under a null scope and no workspace note', () => {
    createNote({ workspaceId: null }, { title: 'Install list' }, { db })
    const titles = listNotesInScope({ workspaceId: null }, { db }).map((n) => n.title)
    expect(titles).toContain('Install list')
    expect(titles).not.toContain('Listed in B')
  })

  it('keeps the unscoped list as it was, for the callers that have no workspace', () => {
    const titles = listNotes({ db }).map((n) => n.title)
    expect(titles).toContain('Listed in A')
    expect(titles).toContain('Listed in B')
  })
})
