import { describe, expect, it } from 'vitest'
import type { Block } from '@learning-hub/core/blocks/index'
import {
  PAGE_EXPORT_VERSION,
  canSavePageFile,
  pageExportFile,
  pageExportName,
} from '@learning-hub/core/pages/export'
import { savePageFile } from '../src/components/pages/designer/savePageFile'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'

function block(over: Partial<Block> & { id: string }): Block {
  return {
    pageId: 'page-1',
    parentId: null,
    type: 'paragraph',
    props: {},
    text: [{ t: over.id }],
    position: 'a0',
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
    ...over,
  } as Block
}

describe('exporting a page (DSG-9002)', () => {
  it('writes the page name, its blocks, their positions and their settings', () => {
    const file = pageExportFile({ id: 'page-1', title: 'Meeting notes' }, [
      block({ id: 'first', position: 'a1' }),
      block({ id: 'second', position: 'a2', props: { surface: 'raised' } }),
    ])
    const parsed = JSON.parse(file.text)
    expect(parsed.version).toBe(PAGE_EXPORT_VERSION)
    expect(parsed.name).toBe('Meeting notes')
    expect(parsed.blocks.map((row: { id: string }) => row.id)).toEqual(['first', 'second'])
    expect(parsed.blocks[1].position).toBe('a2')
    expect(parsed.blocks[1].props).toEqual({ surface: 'raised' })
  })

  it('never carries another page', () => {
    const file = pageExportFile({ id: 'page-1', title: 'Mine' }, [
      block({ id: 'mine', position: 'a1' }),
      block({ id: 'theirs', pageId: 'page-2', position: 'a1' }),
    ])
    const parsed = JSON.parse(file.text)
    expect(parsed.blocks.map((row: { id: string }) => row.id)).toEqual(['mine'])
  })

  it('exports a page with no blocks', () => {
    const file = pageExportFile({ id: 'page-1', title: 'Empty' }, [])
    expect(JSON.parse(file.text).blocks).toEqual([])
    expect(canSavePageFile(file)).toBe(true)
  })

  it('names the file from the page, in any script, without a path character', () => {
    expect(pageExportName('Meeting notes')).toBe('Meeting notes.json')
    expect(pageExportName('ملاحظات / اليوم')).toBe('ملاحظات - اليوم.json')
    expect(pageExportName('   ')).toBe('page.json')
  })

  it('writes nothing when the file was not built', () => {
    expect(canSavePageFile({ name: 'page.json', text: '' })).toBe(false)
    expect(canSavePageFile({ name: 'page', text: '{}' })).toBe(false)
    expect(() => savePageFile({ name: 'page.json', text: '' })).toThrow()
  })

  it('states that the page was saved and offers to try again, in both languages', () => {
    for (const catalog of [en, ar]) {
      expect(catalog['designer.export.done']).toMatch(/\{name\}/)
      expect(catalog['designer.export.failed'].length).toBeGreaterThan(10)
    }
  })
})
