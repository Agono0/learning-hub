import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Block } from '@learning-hub/core/blocks'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'
import {
  PRINT_LINE_CHARS,
  PRINT_SHORT_LINES,
  printLineCount,
  printSheetBlocks,
} from '@learning-hub/core/pages/print-sheet'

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
