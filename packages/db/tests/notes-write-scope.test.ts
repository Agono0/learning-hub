/**
 * The notes family writes the workspace it was given (MIG-002, #2421).
 *
 * Two things are held here. First, a scope that arrives is written on every row the create makes -
 * the note, its links and its bullets - because a row that keeps a NULL workspace while its parent
 * has one is the half-scoped state the programme exists to remove. Second, a scope that does not
 * arrive throws and names the function: the box cannot run a typecheck, so this throw is what makes a
 * caller who forgot the argument loud on its first call instead of quietly writing NULL.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { createNote, getDb, noteBullets, noteLinks, notes, updateNote } from '../src/index'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-notes-scope-')), 'db.db')

beforeAll(async () => {
  const { initDb } = await import('../src/index')
  await initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('a note write carries its workspace', () => {
  it('writes the scope on the note, its links and its bullets', () => {
    const db = getDb()
    const first = createNote({ workspaceId: 'ws-notes' }, { title: 'Membranes' }).note
    const second = createNote(
      { workspaceId: 'ws-notes' },
      {
        title: 'Transport',
        content: 'links to [[Membranes]]\n- one bullet\n- two bullets',
      },
    )

    expect(first.workspaceId).toBe('ws-notes')
    expect(second.note.workspaceId).toBe('ws-notes')
    expect(second.bulletsCount).toBe(2)
    const bullets = db
      .select()
      .from(noteBullets)
      .where(eq(noteBullets.noteId, second.note.id))
      .all()
    expect(bullets.length).toBe(2)
    for (const bullet of bullets) expect(bullet.workspaceId).toBe('ws-notes')
    const links = db.select().from(noteLinks).where(eq(noteLinks.fromNoteId, second.note.id)).all()
    expect(links.length).toBe(1)
    expect(links[0]!.workspaceId).toBe('ws-notes')
  })

  it('keeps the install-level null as a real answer', () => {
    const made = createNote({ workspaceId: null }, { title: 'Single device note' }).note
    expect(made.workspaceId).toBeNull()
  })

  it('throws, naming the function, when a caller passes no scope at all', () => {
    expect(() => createNote(undefined as never, { title: 'Forgotten scope' })).toThrow(/createNote/)
    expect(() => updateNote(undefined as never, 1, { title: 'x' })).toThrow(/updateNote/)
    const db = getDb()
    expect(db.select().from(notes).where(eq(notes.title, 'Forgotten scope')).all()).toEqual([])
  })
})
