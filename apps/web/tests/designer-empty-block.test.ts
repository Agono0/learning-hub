import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { normalizeRuns, spliceRuns, toPlainText, type Run } from '@learning-hub/core/blocks/index'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'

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
