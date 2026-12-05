import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { normalizeRuns, spliceRuns, toPlainText, type Run } from '@learning-hub/core/blocks/index'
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'empty-block-')), 'db.sqlite')

describe('an empty block (DSG-9100)', () => {
  it('stays on the page through a save and a read', async () => {
    const store = await import('@learning-hub/db')
    const { newBlockId } = await import('@learning-hub/core/blocks/index')
    const workspace = store.createPageWorkspace('Empty blocks')
    const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Outline' })
    const empty = newBlockId()
    store.insertPageBlock({ id: empty, pageId: page.id, type: 'paragraph' })
    const read = store.readPageBlocks(page.id)
    expect(read.map((block) => block.id)).toContain(empty)
    expect(read.find((block) => block.id === empty)?.text).toEqual([])
    store.updatePageBlock(page.id, empty, { text: [] })
    expect(store.readPageBlocks(page.id).map((block) => block.id)).toContain(empty)
  })

  it('never writes the placeholder into the block', () => {
    const empty: Run[] = []
    expect(toPlainText(empty)).toBe('')
    expect(normalizeRuns([{ t: '' }])).toEqual([])
    // clearing a filled block returns it to empty, with nothing left behind
    expect(normalizeRuns(spliceRuns([{ t: 'notes' }], ''))).toEqual([])
  })

  it('keeps the first character typed into it', () => {
    const typed = spliceRuns([], 'a')
    expect(toPlainText(typed)).toBe('a')
    expect(typed).toEqual([{ t: 'a' }])
  })
})

describe('a page of empty blocks (DSG-9102)', () => {
  it('saves and opens, with no count or mark about the empty blocks', async () => {
    const store = await import('@learning-hub/db')
    const { newBlockId } = await import('@learning-hub/core/blocks/index')
    const workspace = store.createPageWorkspace('Shape first')
    const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Draft layout' })
    for (let index = 0; index < 3; index += 1)
      store.insertPageBlock({ id: newBlockId(), pageId: page.id, type: 'paragraph' })
    expect(store.getPageTree(page.id)).toHaveLength(3)
    const stored = store.getStoredPage(page.id, workspace.id)
    expect(JSON.stringify(stored)).not.toMatch(/unfinished|placeholder|needs attention/i)
  })
})

describe('an empty block a visitor sees (DSG-9103)', () => {
  it('carries no words for a reader to draw', async () => {
    const store = await import('@learning-hub/db')
    const { newBlockId } = await import('@learning-hub/core/blocks/index')
    const workspace = store.createPageWorkspace('Shared draft')
    const page = store.createStoredPage({ workspaceId: workspace.id, title: 'Shared' })
    const empty = newBlockId()
    store.insertPageBlock({ id: empty, pageId: page.id, type: 'paragraph' })
    const blocks = store.readPageBlocks(page.id)
    const block = blocks.find((row) => row.id === empty)!
    expect(toPlainText(block.text)).toBe('')
    expect(JSON.stringify(blocks)).not.toMatch(/write something|placeholder/i)
  })
})

describe('the words around an empty block (DSG-9104)', () => {
  it('states that a block can be left empty, in both languages', () => {
    for (const catalog of [en, ar]) {
      const help = catalog['designer.empty.help']
      expect(help.length).toBeGreaterThan(10)
      expect(catalog['designer.block.textPlaceholder'].length).toBeGreaterThan(3)
    }
    expect(en['designer.empty.help']).toMatch(/left empty/i)
    expect(en['designer.empty.help']).not.toMatch(/unfinished|incomplete|required/i)
  })

  it('keeps no string that counts or nags about empty blocks', () => {
    for (const key of Object.keys(en)) {
      expect(key).not.toMatch(/designer\..*(empty|blank).*(count|warn|unfinished|nag)/i)
      expect(en[key]).not.toMatch(/blocks? (are|is) empty|empty blocks? (count|found)/i)
    }
  })
})
