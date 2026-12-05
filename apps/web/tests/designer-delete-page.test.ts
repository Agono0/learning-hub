import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'
import {
  DELETE_UNDO_MS,
  canUndoPageDelete,
  undoShareLeft,
} from '@learning-hub/core/pages/delete-page'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'delete-page-')), 'db.sqlite')

describe('the question before a page goes (DSG-9001)', () => {
  it('names the page in the question, in both languages', () => {
    const english = createTranslator('en').t('designer.delete.title', { name: 'Meeting notes' })
    const arabic = createTranslator('ar').t('designer.delete.title', { name: 'ملاحظات' })
    expect(english).toContain('Meeting notes')
    expect(arabic).toContain('ملاحظات')
    expect(english).toMatch(/\?$/)
    expect(arabic).toMatch(/\؟$/)
  })

  it('states that the page and its blocks will be gone', () => {
    expect(en['designer.delete.body']).toMatch(/blocks/i)
    expect(ar['designer.delete.body'].length).toBeGreaterThan(10)
    expect(en['designer.delete.confirm']).toMatch(/delete/i)
    expect(en['designer.delete.cancel']).toMatch(/keep/i)
  })
})

describe('the ten seconds after it goes (DSG-9001 rule 2)', () => {
  it('offers undo for ten seconds and no longer', () => {
    expect(DELETE_UNDO_MS).toBe(10_000)
    expect(canUndoPageDelete(0)).toBe(true)
    expect(canUndoPageDelete(9_999)).toBe(true)
    expect(canUndoPageDelete(10_000)).toBe(true)
    expect(canUndoPageDelete(10_001)).toBe(false)
    expect(undoShareLeft(0)).toBe(1)
    expect(undoShareLeft(5_000)).toBeCloseTo(0.5)
    expect(undoShareLeft(10_000)).toBe(0)
  })

  it('brings the page back with its blocks', async () => {
    const store = await import('@learning-hub/db')
    const { newBlockId } = await import('@learning-hub/core/blocks/index')
    const workspace = store.createPageWorkspace('Deleting')
    const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Packing list' })
    store.insertPageBlock({
      id: newBlockId(),
      pageId: page.id,
      type: 'paragraph',
      text: [{ t: 'Socks' }],
    })
    store.insertPageBlock({
      id: newBlockId(),
      pageId: page.id,
      type: 'paragraph',
      text: [{ t: 'Charger' }],
    })
    expect(store.readPageBlocks(page.id)).toHaveLength(2)

    store.changeStoredPageTree(page.id, workspace.id, { kind: 'trash' })
    expect(store.listStoredPages(workspace.id).map((row) => row.id)).not.toContain(page.id)

    store.changeStoredPageTree(page.id, workspace.id, { kind: 'restore' })
    expect(store.listStoredPages(workspace.id).map((row) => row.id)).toContain(page.id)
    expect(store.readPageBlocks(page.id)).toHaveLength(2)
  })

  it('never touches another page', async () => {
    const store = await import('@learning-hub/db')
    const workspace = store.createPageWorkspace('Two pages')
    const kept = store.createStoredPage({ workspaceId: workspace.id, title: 'Kept' })
    const gone = store.createStoredPage({ workspaceId: workspace.id, title: 'Gone' })
    store.changeStoredPageTree(gone.id, workspace.id, { kind: 'trash' })
    expect(store.listStoredPages(workspace.id).map((row) => row.id)).toContain(kept.id)
    expect(store.listStoredPages(workspace.id).map((row) => row.id)).not.toContain(gone.id)
  })
})
