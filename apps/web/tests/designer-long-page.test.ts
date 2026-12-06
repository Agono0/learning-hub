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
    // The Arabic selects on the number, so the placeholder carries a plural block.
    expect(ar['designer.long.help']).toMatch(/\{max[,\}]/)
  })

  it('keeps no outline, section or pager copy', () => {
    for (const [key, value] of Object.entries(en)) {
      expect(key).not.toMatch(/designer\..*(outline|section|pager|page \d)/i)
      expect(value).not.toMatch(/outline|load more|next page/i)
    }
  })
})
