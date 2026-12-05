import { describe, expect, it } from 'vitest'
import type { Block } from '@learning-hub/core/blocks/index'
import {
  DESIGNER_MAX_BLOCKS,
  blockWindow,
  canAddDesignerBlock,
  estimateBlockHeight,
  findInPage,
  stepMatch,
} from '@learning-hub/core/blocks/long-page'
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

describe('find on one page (DSG-9801)', () => {
  const page = [
    block({ id: 'one', position: 'a1', text: [{ t: 'Meeting notes and more notes' }] }),
    block({ id: 'two', position: 'a2', type: 'heading', text: [{ t: 'Notes for today' }] }),
    block({
      id: 'three',
      position: 'a3',
      type: 'to_do',
      props: { checked: true },
      text: [{ t: 'Read the notes' }],
    }),
  ]

  it('finds the words in every kind of block and counts each match once', () => {
    const found = findInPage(page, 'notes')
    expect(found.count).toBe(4)
    expect(found.byBlock.get('one')).toHaveLength(2)
    expect(found.byBlock.get('two')).toHaveLength(1)
    expect(found.byBlock.get('three')).toHaveLength(1)
  })

  it('finds a match inside a ticked checklist item', () => {
    expect(findInPage(page, 'read the').count).toBe(1)
  })

  it('ignores case and reports the range inside the block', () => {
    const found = findInPage(page, 'MEETING')
    expect(found.count).toBe(1)
    expect(found.matches[0]).toEqual({ blockId: 'one', start: 0, end: 7 })
  })

  it('never searches an image, an embed or a link address', () => {
    const found = findInPage(
      [
        block({ id: 'pic', position: 'a1', type: 'image', props: { alt: 'notes' } }),
        block({ id: 'embed', position: 'a2', type: 'embed', text: [{ t: 'notes.example.com' }] }),
        block({
          id: 'link',
          position: 'a3',
          text: [{ t: 'the page', m: { href: 'https://notes.example.com/x' } }],
        }),
      ],
      'notes',
    )
    expect(found.count).toBe(0)
  })

  it('says nothing matched and keeps the words the user typed', () => {
    const found = findInPage(page, 'invoice')
    expect(found.count).toBe(0)
    expect(found.query).toBe('invoice')
    expect(found.matches).toEqual([])
  })

  it('steps through the matches and wraps at both ends', () => {
    expect(stepMatch(4, 0, 1)).toBe(1)
    expect(stepMatch(4, 3, 1)).toBe(0)
    expect(stepMatch(4, 0, -1)).toBe(3)
    expect(stepMatch(0, 0, 1)).toBe(-1)
  })
})

describe('a page of hundreds of blocks (DSG-9800)', () => {
  it('keeps only the blocks near the screen in the window', () => {
    const heights = Array.from({ length: 400 }, () => 80)
    const window = blockWindow(heights, 8000, 800)
    expect(window.start).toBeGreaterThan(80)
    expect(window.end - window.start).toBeLessThan(60)
    expect(window.before).toBe(window.start * 80)
    expect(window.before + window.after).toBeLessThan(400 * 80)
  })

  it('works a block height out from its words before it is drawn', () => {
    const short = estimateBlockHeight(block({ id: 'short', text: [{ t: 'one line' }] }), 700)
    const long = estimateBlockHeight(block({ id: 'long', text: [{ t: 'word '.repeat(400) }] }), 700)
    expect(long).toBeGreaterThan(short)
    expect(short).toBeGreaterThanOrEqual(52)
  })

  it('refuses the next block past two thousand', () => {
    expect(DESIGNER_MAX_BLOCKS).toBe(2000)
    expect(canAddDesignerBlock(DESIGNER_MAX_BLOCKS - 1)).toBe(true)
    expect(canAddDesignerBlock(DESIGNER_MAX_BLOCKS)).toBe(false)
  })
})

describe('the words around a long page (DSG-9804)', () => {
  it('states that a page scrolls as one and how many blocks it holds', () => {
    for (const catalog of [en, ar]) {
      expect(catalog['designer.long.help'].length).toBeGreaterThan(20)
      expect(catalog['designer.long.full'].length).toBeGreaterThan(10)
      expect(catalog['designer.find.none'].length).toBeGreaterThan(10)
    }
    expect(en['designer.long.help']).toMatch(/scrolls as one/i)
    expect(en['designer.long.help']).toMatch(/\{max\}/)
    expect(ar['designer.long.help']).toMatch(/\{max\}/)
  })

  it('keeps no outline, section or pager copy', () => {
    for (const [key, value] of Object.entries(en)) {
      expect(key).not.toMatch(/designer\..*(outline|section|pager|page \d)/i)
      expect(value).not.toMatch(/outline|load more|next page/i)
    }
  })
})
