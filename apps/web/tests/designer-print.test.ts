import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Block } from '@learning-hub/core/blocks'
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
  PRINT_LINE_CHARS,
  PRINT_SHORT_LINES,
  printLineCount,
  printSheetBlocks,
} from '@learning-hub/core/pages/print-sheet'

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
    type: 'text',
    props: {},
    text: [{ t: over.id }],
    position: 'a0',
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
    ...over,
  } as Block
}

describe('print sheet model (DSG-9500)', () => {
  it('draws the visible blocks in their own order and nests children under their parent', () => {
    const rows = printSheetBlocks([
      block({ id: 'second', position: 'a2' }),
      block({ id: 'first', position: 'a1' }),
      block({ id: 'child', parentId: 'first', position: 'a0' }),
    ])
    expect(rows.map((row) => row.block.id)).toEqual(['first', 'second'])
    expect(rows[0].children.map((row) => row.block.id)).toEqual(['child'])
  })

  it('leaves a hidden or deleted block off the sheet, and its children with it', () => {
    const rows = printSheetBlocks([
      block({ id: 'shown', position: 'a1' }),
      block({ id: 'hidden', position: 'a2', props: { hidden: true } }),
      block({ id: 'gone', position: 'a3', deletedAt: 5 }),
      block({ id: 'hidden-child', parentId: 'hidden', position: 'a1' }),
    ])
    expect(rows.map((row) => row.block.id)).toEqual(['shown'])
    expect(rows[0].children).toEqual([])
  })

  it('keeps a short block whole and lets a long one break', () => {
    const short = printLineCount('one line')
    expect(short).toBeLessThanOrEqual(PRINT_SHORT_LINES)
    const longText = Array.from({ length: PRINT_SHORT_LINES + 1 }, () => 'line').join('\n')
    const rows = printSheetBlocks([
      block({ id: 'short', position: 'a1', text: [{ t: 'a line' }] }),
      block({ id: 'long', position: 'a2', text: [{ t: longText }] }),
    ])
    expect(rows[0].short).toBe(true)
    expect(rows[1].lines).toBe(PRINT_SHORT_LINES + 1)
    expect(rows[1].short).toBe(false)
  })

  it('wraps a long line rather than counting it as one', () => {
    expect(printLineCount('x'.repeat(PRINT_LINE_CHARS + 1))).toBe(2)
    expect(printLineCount('')).toBe(1)
  })

  it('carries the block surface onto paper', () => {
    const rows = printSheetBlocks([
      block({ id: 'plain', position: 'a1' }),
      block({ id: 'raised', position: 'a2', props: { surface: 'raised' } }),
    ])
    expect(rows.map((row) => row.surface)).toEqual(['page', 'raised'])
  })
})

describe('print copy (DSG-9504)', () => {
  it('states that printing uses the browser and makes no file, in both languages', () => {
    for (const catalog of [en, ar]) {
      const help = catalog['designer.print.help']
      expect(help.length).toBeGreaterThan(20)
    }
    expect(en['designer.print.help']).toMatch(/browser/i)
    expect(en['designer.print.help']).not.toMatch(/pdf|download/i)
  })

  it('names the share view for a reader who wants comments on paper', () => {
    expect(en['designer.print.comments']).toMatch(/share view/i)
    expect(ar['designer.print.comments'].length).toBeGreaterThan(10)
  })

  it('keeps a line in the stylesheet for a hidden block and for the address foot', () => {
    const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
    expect(css).toContain('[data-designer-print-sheet] [data-print-address]')
    expect(css).toContain("[data-designer-print-sheet] [data-print-short='true']")
  })
})
