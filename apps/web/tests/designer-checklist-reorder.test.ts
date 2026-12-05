import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'checklist-move-')), 'db.sqlite')

describe('dragging an item (DSG-9703 rule 6)', () => {
  it('moves it inside its own checklist and saves the new order', async () => {
    const store = await import('@learning-hub/db')
    const { newBlockId } = await import('@learning-hub/core/blocks/index')
    const workspace = store.createPageWorkspace('Reordering')
    const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Packing' })
    const listId = newBlockId()
    store.insertPageBlock({ id: listId, pageId: page.id, type: 'checklist' })
    const ids = [newBlockId(), newBlockId(), newBlockId()]
    for (const [index, id] of ids.entries())
      store.insertPageBlock({
        id,
        pageId: page.id,
        parentId: listId,
        type: 'to_do',
        text: [{ t: `item ${index}` }],
      })
    const { compareSiblings } = await import('@learning-hub/core/blocks/index')
    const order = () =>
      store
        .readPageBlocks(page.id)
        .filter((block) => block.parentId === listId)
        .sort(compareSiblings)
        .map((block) => block.id)
    expect(order()).toEqual(ids)

    store.moveChecklistPageItem(page.id, ids[0], 2)
    expect(order()).toEqual([ids[1], ids[2], ids[0]])

    // A drop past the end lands last rather than failing, and the item never leaves its block.
    store.moveChecklistPageItem(page.id, ids[0], 99)
    expect(order()).toEqual([ids[1], ids[2], ids[0]])
    store.moveChecklistPageItem(page.id, ids[2], 0)
    expect(order()).toEqual([ids[2], ids[1], ids[0]])
    expect(store.readPageBlocks(page.id).find((block) => block.id === ids[2])?.parentId).toBe(
      listId,
    )
  })

  it('refuses an item that is not on the page', async () => {
    const store = await import('@learning-hub/db')
    const { newBlockId } = await import('@learning-hub/core/blocks/index')
    const workspace = store.createPageWorkspace('Locked')
    const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Locked list' })
    const listId = newBlockId()
    store.insertPageBlock({ id: listId, pageId: page.id, type: 'checklist' })
    const itemId = newBlockId()
    store.insertPageBlock({ id: itemId, pageId: page.id, parentId: listId, type: 'to_do' })
    store.moveChecklistPageItem(page.id, itemId, 0)
    expect(() => store.moveChecklistPageItem(page.id, newBlockId(), 0)).toThrow()
  })
})
