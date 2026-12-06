/** A release note keeps its id through edits (#3839). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createNote } from '@learning-hub/core/courses/release-note'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { courseReleaseNotes } from '../src/schema'
import { editCourseReleaseNote, saveCourseReleaseNote } from '../src/repos/course-authoring'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'release-note-id-')), 'db.sqlite') })
  setDb(db)
})

describe('release note id', () => {
  it('is the id the first write gave it, after an edit', () => {
    const at = 1_000_000
    saveCourseReleaseNote(
      {
        workspaceId: 'ws-1',
        id: 'note-given-by-client',
        note: createNote({ courseId: 'c1', edition: 'e1', body: 'First.', locale: 'en', at }),
      },
      db,
    )
    const edited = editCourseReleaseNote(
      { workspaceId: 'ws-1', courseId: 'c1', edition: 'e1', body: 'Second.', at: at + 1000 },
      db,
    )
    expect(edited.ok).toBe(true)
    const rows = db.select().from(courseReleaseNotes).all()
    expect(rows).toHaveLength(1)
    expect(rows[0]!.id).toBe('note-given-by-client')
    expect(rows[0]!.body).toBe('Second.')
  })
})
