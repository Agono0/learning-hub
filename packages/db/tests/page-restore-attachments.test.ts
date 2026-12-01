import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, workspaceFileBlobs, workspaceFiles, type LearningHubDB } from '../src/index'
import { createStoredPage, restoreStoredPageVersion, updateStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'restore-attach-')), 'db.sqlite') })
})

function storeFile(workspaceId: string, id: string, name: string) {
  const hash = `hash-${id}`
  db.insert(workspaceFileBlobs).values({ hash, bytes: 1, dataBase64: 'AA==', createdAt: 1 }).run()
  db.insert(workspaceFiles)
    .values({ id, workspaceId, name, mime: 'image/png', bytes: 1, hash, createdAt: 1 })
    .run()
}

it('names the attachments a restored version points at that are gone (HIS-026 rule 6)', () => {
  const ws = createPageWorkspace('Restore attachments', db).id
  storeFile(ws, 'file-kept', 'kept.png')
  const page = createStoredPage(
    {
      workspaceId: ws,
      title: 'P',
      markdown:
        '![kept](lh-file:file-kept)\n\n![gone](lh-file:file-gone)\n\n![gone again](lh-file:file-gone)',
    },
    db,
  )
  updateStoredPage(page.id, ws, { markdown: 'Body without the embeds' }, db)
  const restored = restoreStoredPageVersion(page.id, ws, 1, db)
  expect(restored.missingAttachments).toEqual([{ id: 'file-gone', name: 'gone' }])
})

it('answers an empty list when every attachment is still there', () => {
  const ws = createPageWorkspace('Restore attachments ok', db).id
  storeFile(ws, 'file-here', 'here.png')
  const page = createStoredPage(
    { workspaceId: ws, title: 'P', markdown: '![here](lh-file:file-here)' },
    db,
  )
  updateStoredPage(page.id, ws, { markdown: 'Moved on' }, db)
  expect(restoreStoredPageVersion(page.id, ws, 1, db).missingAttachments).toEqual([])
})
