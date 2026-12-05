/**
 * Checklist persistence (spec 06.97): the cap, the one-row tick, and return in an item.
 *
 * These run against a real temp SQLite file because the rules that matter are about what lands in
 * the block rows: a press writes one row, the words can be edited after a tick without losing it,
 * and item 101 is refused instead of stored.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { newBlockId, textToRuns } from '@learning-hub/core/blocks/index'
import {
  CHECKLIST_MAX_ITEMS,
  CHECKLIST_TYPE,
  ChecklistLimitError,
} from '@learning-hub/core/blocks/checklist'
import {
  appendChecklistPageItem,
  enterChecklistPageItem,
  getPageTree,
  insertPageBlock,
  setChecklistPageItemChecked,
  toggleChecklistPageItem,
  updatePageBlock,
} from '../src/repos/blocks'
import { createStoredPage } from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

async function setup() {
  const { initDb } = await import('../src/index')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'checklist-')), 'db.sqlite') })
  const workspace = createPageWorkspace('Checklist', db)
  const page = createStoredPage({ workspaceId: workspace.id, title: 'Groceries', markdown: '' })
  const checklistId = newBlockId()
  insertPageBlock(
    {
      id: checklistId,
      pageId: page.id,
      type: CHECKLIST_TYPE,
      text: textToRuns('Groceries'),
    },
    { db },
  )
  return { db, pageId: page.id, checklistId }
}

const items = (pageId: string, db: Awaited<ReturnType<typeof setup>>['db']) =>
  getPageTree(pageId, { db }).filter((b) => b.parentId !== null && b.type === 'to_do')

describe('checklist block persistence (DSG-9700)', () => {
  it('appends items in order and ticks one row per press', async () => {
    const { db, pageId, checklistId } = await setup()
    const milk = newBlockId()
    appendChecklistPageItem(pageId, { id: milk, checklistId, text: 'Milk' }, { db })
    appendChecklistPageItem(pageId, { id: newBlockId(), checklistId, text: 'Bread' }, { db })
    expect(items(pageId, db).map((b) => b.text)).toEqual([textToRuns('Milk'), textToRuns('Bread')])

    const changed = toggleChecklistPageItem(pageId, milk, { db })
    expect(changed).toHaveLength(1)
    expect(changed[0].props.checked).toBe(true)
    expect(items(pageId, db).filter((b) => b.props.checked === true)).toHaveLength(1)
  })

  it('keeps the tick when the words are edited', async () => {
    const { db, pageId, checklistId } = await setup()
    const milk = newBlockId()
    appendChecklistPageItem(pageId, { id: milk, checklistId, text: 'Milk' }, { db })
    setChecklistPageItemChecked(pageId, milk, true, { db })
    updatePageBlock(pageId, milk, { text: textToRuns('Oat milk') }, { db })
    const row = items(pageId, db)[0]
    expect(row.props.checked).toBe(true)
    expect(row.text).toEqual(textToRuns('Oat milk'))
  })

  it('puts the next item after the current one and ends the list on an empty item', async () => {
    const { db, pageId, checklistId } = await setup()
    const first = newBlockId()
    appendChecklistPageItem(pageId, { id: first, checklistId, text: 'Milk' }, { db })
    appendChecklistPageItem(pageId, { id: newBlockId(), checklistId, text: 'Bread' }, { db })

    const next = enterChecklistPageItem(pageId, { itemId: first, id: newBlockId() }, { db })
    expect(next.nextItemId).not.toBeNull()
    expect(items(pageId, db).map((b) => b.text)).toEqual([
      textToRuns('Milk'),
      [],
      textToRuns('Bread'),
    ])

    const ended = enterChecklistPageItem(
      pageId,
      { itemId: next.nextItemId!, id: newBlockId() },
      { db },
    )
    expect(ended.nextItemId).toBeNull()
    expect(ended.changed).toEqual([])
    expect(items(pageId, db)).toHaveLength(3)
  })

  it('refuses item 101 with the checklist code', async () => {
    const { db, pageId, checklistId } = await setup()
    for (let i = 0; i < CHECKLIST_MAX_ITEMS; i++)
      appendChecklistPageItem(pageId, { id: newBlockId(), checklistId, text: `item ${i}` }, { db })
    expect(items(pageId, db)).toHaveLength(100)
    try {
      appendChecklistPageItem(pageId, { id: newBlockId(), checklistId, text: 'one more' }, { db })
      throw new Error('expected the append to be refused')
    } catch (error) {
      expect(error).toBeInstanceOf(ChecklistLimitError)
      expect((error as ChecklistLimitError).code).toBe('checklist-full')
    }
  })
})

it('copies a checklist to another editable page in the same workspace, preserving the source', async () => {
  const { copyStoredPageBlock } = await import('../src/repos/blocks')
  const { updateStoredPage } = await import('../src/repos/pages')
  const { db, pageId, checklistId } = await setup()
  const source = getPageTree(pageId, { db })
  const { workspacePages } = await import('../src/schema')
  const { eq } = await import('drizzle-orm')
  const page = db.select().from(workspacePages).where(eq(workspacePages.id, pageId)).get()!
  const target = createStoredPage({ workspaceId: page.workspaceId, title: 'Copy target' }, db)
  const result = copyStoredPageBlock(page.workspaceId, pageId, checklistId, target.id, {
    db,
    newId: newBlockId,
  })
  expect(result.rootId).not.toBe(checklistId)
  expect(getPageTree(pageId, { db })).toEqual(source)
  expect(getPageTree(target.id, { db }).some((b) => b.id === result.rootId)).toBe(true)
  updateStoredPage(target.id, page.workspaceId, { locked: true }, db)
  expect(() =>
    copyStoredPageBlock(page.workspaceId, pageId, checklistId, target.id, {
      db,
      newId: newBlockId,
    }),
  ).toThrow('cannot be edited')
  expect(() =>
    copyStoredPageBlock('wrong-workspace', pageId, checklistId, target.id, {
      db,
      newId: newBlockId,
    }),
  ).toThrow('Page not found')
})

it('archives and restores a page without changing any block rows', async () => {
  const { archiveStoredPage } = await import('../src/repos/pages')
  const { workspacePages } = await import('../src/schema')
  const { eq } = await import('drizzle-orm')
  const { db, pageId } = await setup()
  const page = db.select().from(workspacePages).where(eq(workspacePages.id, pageId)).get()!
  const before = getPageTree(pageId, { db })
  archiveStoredPage(pageId, page.workspaceId, true, db)
  expect(getPageTree(pageId, { db })).toEqual(before)
  const restored = archiveStoredPage(pageId, page.workspaceId, false, db)
  expect(restored.position).toBe(page.position)
  expect(getPageTree(pageId, { db })).toEqual(before)
})
