import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { en as lane_en_l3_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-settings'
import { en as lane_en_l3_diagnostics } from '@learning-hub/core/i18n/catalogs/lanes/l3-diagnostics'
import { en as lane_en_l3_shell } from '@learning-hub/core/i18n/catalogs/lanes/l3-shell'
import { en as lane_en_l3_designer } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer'
import { en as lane_en_l3_dash } from '@learning-hub/core/i18n/catalogs/lanes/l3-dash'
import { en as lane_en_l3_permission } from '@learning-hub/core/i18n/catalogs/lanes/l3-permission'
import { en as lane_en_l3_notifications } from '@learning-hub/core/i18n/catalogs/lanes/l3-notifications'
import { en as lane_en_l3_rooms } from '@learning-hub/core/i18n/catalogs/lanes/l3-rooms'
import { en as lane_en_l3_pages_ws } from '@learning-hub/core/i18n/catalogs/lanes/l3-pages-ws'
import { en as lane_en_l3_ambient } from '@learning-hub/core/i18n/catalogs/lanes/l3-ambient'
import { en as lane_en_l3_updates } from '@learning-hub/core/i18n/catalogs/lanes/l3-updates'
import { en as lane_en_l3_focus } from '@learning-hub/core/i18n/catalogs/lanes/l3-focus'
import { ar as lane_ar_l3_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-settings'
import { ar as lane_ar_l3_diagnostics } from '@learning-hub/core/i18n/catalogs/lanes/l3-diagnostics'
import { ar as lane_ar_l3_shell } from '@learning-hub/core/i18n/catalogs/lanes/l3-shell'
import { ar as lane_ar_l3_designer } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer'
import { ar as lane_ar_l3_dash } from '@learning-hub/core/i18n/catalogs/lanes/l3-dash'
import { ar as lane_ar_l3_permission } from '@learning-hub/core/i18n/catalogs/lanes/l3-permission'
import { ar as lane_ar_l3_notifications } from '@learning-hub/core/i18n/catalogs/lanes/l3-notifications'
import { ar as lane_ar_l3_rooms } from '@learning-hub/core/i18n/catalogs/lanes/l3-rooms'
import { ar as lane_ar_l3_pages_ws } from '@learning-hub/core/i18n/catalogs/lanes/l3-pages-ws'
import { ar as lane_ar_l3_ambient } from '@learning-hub/core/i18n/catalogs/lanes/l3-ambient'
import { ar as lane_ar_l3_updates } from '@learning-hub/core/i18n/catalogs/lanes/l3-updates'
import { ar as lane_ar_l3_focus } from '@learning-hub/core/i18n/catalogs/lanes/l3-focus'
import {
  DELETE_UNDO_MS,
  canUndoPageDelete,
  undoShareLeft,
} from '@learning-hub/core/pages/delete-page'

const en = {
  ...lane_en_l3_settings,
  ...lane_en_l3_diagnostics,
  ...lane_en_l3_shell,
  ...lane_en_l3_designer,
  ...lane_en_l3_dash,
  ...lane_en_l3_permission,
  ...lane_en_l3_notifications,
  ...lane_en_l3_rooms,
  ...lane_en_l3_pages_ws,
  ...lane_en_l3_ambient,
  ...lane_en_l3_updates,
  ...lane_en_l3_focus,
}
const ar = {
  ...lane_ar_l3_settings,
  ...lane_ar_l3_diagnostics,
  ...lane_ar_l3_shell,
  ...lane_ar_l3_designer,
  ...lane_ar_l3_dash,
  ...lane_ar_l3_permission,
  ...lane_ar_l3_notifications,
  ...lane_ar_l3_rooms,
  ...lane_ar_l3_pages_ws,
  ...lane_ar_l3_ambient,
  ...lane_ar_l3_updates,
  ...lane_ar_l3_focus,
}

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
