import { describe, expect, it } from 'vitest'
import type { Block } from '@learning-hub/core/blocks/index'
import {
  PAGE_EXPORT_VERSION,
  canSavePageFile,
  pageExportFile,
  pageExportName,
} from '@learning-hub/core/pages/export'
import { savePageFile } from '../src/components/pages/designer/savePageFile'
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
