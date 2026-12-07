import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, createNote, getNoteDetail, updateNote, type LearningHubDB } from '../src/index'
import { projectLegacyNotes } from '../src/repos/page-note-bridge'
import { getStoredPage, updateStoredPage } from '../src/repos/pages'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pagebridge-')), 'db.sqlite') })
})
it('projects once with stable aliases, exact original bytes and no note mutation', () => {
  const content = '## نص عربي\r\n\n[[Other]] **bold**'
  const note = createNote({ workspaceId: null }, { title: 'Original', content }, { db }).note
  const before = getNoteDetail(note.id, { db })!.note
  const first = projectLegacyNotes(db)
  expect(first.imported).toBe(1)
  const page = getStoredPage(`note:${note.id}`, first.workspaceId, db)
  expect(page.legacyContent).toBe(content)
  expect(page.legacyNoteId).toBe(note.id)
  expect(getNoteDetail(note.id, { db })!.note).toEqual(before)
  updateNote({ workspaceId: null }, note.id, { title: 'Changed in notes' }, { db })
  expect(projectLegacyNotes(db).imported).toBe(0)
  expect(getStoredPage(page.page.id, first.workspaceId, db).page.title).toBe('Original')
  expect(() => updateStoredPage(page.page.id, first.workspaceId, { title: 'No' }, db)).toThrow(
    'read-only',
  )
})
