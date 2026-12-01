/**
 * One body reader for the link index (spec 05 KNW-247).
 *
 * A page opened in the block editor keeps its body in `workspace_blocks`; its JSON copy in
 * `workspace_page_bodies.blocks` stops changing and `blocks_migrated_at` says which copy is the
 * body. Anything that reads the JSON copy indexes content the editor replaced: the rebuild drops
 * the links of every edited page and never sees a link the editor added.
 *
 * The write the editor makes is `insertPageBlock` - it copies the JSON body into block rows and
 * appends there - so these tests drive that and then read through each of the three readers.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Run } from '@learning-hub/core/blocks/index'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'bodyreader-')), 'db.sqlite')

let store: typeof import('@learning-hub/db')
let newBlockId: typeof import('@learning-hub/core/blocks/index').newBlockId

beforeAll(async () => {
  store = await import('@learning-hub/db')
  newBlockId = (await import('@learning-hub/core/blocks/index')).newBlockId
})

/** A link run, written the way the editor writes one. */
const pageLink = (title: string): Run => ({ t: '\ufffc', ref: { kind: 'page', title } })

/** A workspace whose source page holds a link that only the block editor ever wrote. */
function pageWithLinkWrittenInTheEditor() {
  const workspace = store.createPageWorkspace('Body reader')
  const target = store.createStoredPage({ workspaceId: workspace.id, title: 'Target' })
  const source = store.createStoredPage({ workspaceId: workspace.id, title: 'Source' })
  store.insertPageBlock({
    id: newBlockId(),
    pageId: source.id,
    type: 'paragraph',
    text: [{ t: 'see ' }, pageLink('Target')],
  })
  return { workspace, target, source }
}

it('rebuilds the link rows of a page whose body lives in block rows', () => {
  const { workspace, target, source } = pageWithLinkWrittenInTheEditor()
  store.rebuildWorkspacePageLinks(store.getDb(), workspace.id)
  expect(store.storedPageBacklinks(target.id, workspace.id).map((row) => row.sourcePageId)).toEqual(
    [source.id],
  )
})

it('builds the index rows of a page whose body lives in block rows', () => {
  const { workspace, source } = pageWithLinkWrittenInTheEditor()
  store.rebuildLinkIndex({ workspaceId: workspace.id })
  const rows = store.listPageLinkRows({ workspaceId: workspace.id, pageId: source.id }, {})
  expect(rows.map((row) => row.displayText ?? '')).toContain('Target')
})

it('exports a row body that was written in the block editor', () => {
  const workspace = store.createPageWorkspace('Row bodies')
  const database = store.createStoredDatabase({ workspaceId: workspace.id, title: 'Rows' })
  const row = store.createStoredDatabaseRow(database.id, workspace.id, { title: 'Row one' })
  store.insertPageBlock({
    id: newBlockId(),
    pageId: row.pageId,
    type: 'paragraph',
    text: [{ t: 'Written in the editor' }],
  })
  const exported = store.exportStoredDatabase(database.id, workspace.id, { format: 'json' })
  expect(exported).toContain('Written in the editor')
})

it('all three readers see one body the block editor wrote', () => {
  const workspace = store.createPageWorkspace('Integrated body reader')
  const target = store.createStoredPage({ workspaceId: workspace.id, title: 'Target' })
  const source = store.createStoredPage({ workspaceId: workspace.id, title: 'Source' })
  const database = store.createStoredDatabase({ workspaceId: workspace.id, title: 'Rows' })
  const row = store.createStoredDatabaseRow(database.id, workspace.id, { title: 'Row one' })
  // Two bodies written by the editor: a link in a page, and text in a database row page.
  store.insertPageBlock({
    id: newBlockId(),
    pageId: source.id,
    type: 'paragraph',
    text: [{ t: 'see ' }, pageLink('Target')],
  })
  store.insertPageBlock({
    id: newBlockId(),
    pageId: row.pageId,
    type: 'paragraph',
    text: [{ t: 'Written in the editor' }],
  })

  // 1. the workspace link rebuild
  store.rebuildWorkspacePageLinks(store.getDb(), workspace.id)
  expect(store.storedPageBacklinks(target.id, workspace.id).map((r) => r.sourcePageId)).toEqual([
    source.id,
  ])
  // 2. the link index rebuild
  store.rebuildLinkIndex({ workspaceId: workspace.id })
  expect(
    store
      .listPageLinkRows({ workspaceId: workspace.id, pageId: source.id }, {})
      .map((r) => r.displayText ?? ''),
  ).toContain('Target')
  // 3. the database JSON export
  expect(store.exportStoredDatabase(database.id, workspace.id, { format: 'json' })).toContain(
    'Written in the editor',
  )
})
