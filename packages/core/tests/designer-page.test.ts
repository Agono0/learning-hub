/**
 * The page designer's rules: the block registry it draws from, and the operations a person's
 * presses turn into (DSG-11700, DSG-13900, DSG-14000, DSG-14100, DSG-15100, DSG-15400, DSG-15500).
 *
 * These are the two things the unit's done table names - the block registry and move - plus the
 * readers the designer uses for the kinds it draws. Nothing here touches React: the component is a
 * view over these functions.
 */
import { describe, expect, it } from 'vitest'
import { BUILTIN_SPECS } from '../src/blocks/specs'
import { parseProps } from '../src/blocks/registry'
import { defaultRegistry } from '../src/blocks'
import type { Block } from '../src/blocks/tree'
import {
  arrowMove,
  captionOf,
  childBlocks,
  counterProps,
  deletePlan,
  designerRows,
  hiddenSummary,
  linkRowsProps,
  pageFootnotes,
  pinnedRow,
  selectionFor,
  stepsProps,
  topLevelBlocks,
} from '../src/blocks/designer-page'

function block(over: Partial<Block> & { id: string; position: string }): Block {
  return {
    id: over.id,
    pageId: 'page-1',
    parentId: over.parentId ?? null,
    type: over.type ?? 'paragraph',
    props: over.props ?? {},
    text: over.text ?? [],
    position: over.position,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: over.deletedAt ?? null,
  }
}

function words(text: string) {
  return [{ t: text }]
}

/** Three paragraphs in order, then a fourth hidden one. */
function page(): Block[] {
  return [
    block({ id: 'b1', position: 'a', text: words('first') }),
    block({ id: 'b2', position: 'b', text: words('second') }),
    block({ id: 'b3', position: 'c', text: words('third') }),
  ]
}

describe('the block registry the designer draws from', () => {
  it('holds the fifteen kinds the editor has always offered', () => {
    const types = BUILTIN_SPECS.map((spec) => spec.type)
    for (const type of [
      'paragraph',
      'heading',
      'bulleted_list_item',
      'numbered_list_item',
      'to_do',
      'toggle',
      'quote',
      'callout',
      'code',
      'divider',
      'equation',
      'checklist',
      'image',
      'table',
      'flashcard',
    ]) {
      expect(types).toContain(type)
    }
  })

  it('holds the three kinds the designer draws that the registry did not have', () => {
    const types = BUILTIN_SPECS.map((spec) => spec.type)
    expect(types).toContain('counter')
    expect(types).toContain('steps')
    expect(types).toContain('link_list')
  })

  it('registers every kind, and every default prop set parses back to itself', () => {
    const registry = defaultRegistry
    for (const spec of BUILTIN_SPECS) {
      expect(registry.get(spec.type)).toBeDefined()
      const parsed = parseProps(spec, spec.defaultProps)
      for (const key of Object.keys(spec.defaultProps)) {
        expect(parsed[key]).toEqual(spec.defaultProps[key])
      }
    }
  })

  it('writes a carrier for the three new kinds, which Markdown cannot express', () => {
    for (const type of ['counter', 'steps', 'link_list']) {
      const spec = BUILTIN_SPECS.find((entry) => entry.type === type)
      expect(spec?.markdown?.carrierOnly).toBe(true)
      expect(spec?.holdsText).toBe(false)
    }
  })

  it('gives each new kind a plain text for search and previews', () => {
    const counter = BUILTIN_SPECS.find((spec) => spec.type === 'counter')
    const steps = BUILTIN_SPECS.find((spec) => spec.type === 'steps')
    const links = BUILTIN_SPECS.find((spec) => spec.type === 'link_list')
    expect(counter?.toPlainText?.({ text: [], props: { label: 'Laps' } })).toBe('Laps')
    expect(
      steps?.toPlainText?.({
        text: [],
        props: {
          steps: [
            { text: 'Boil', done: false },
            { text: 'Steep', done: true },
          ],
        },
      }),
    ).toBe('Boil\nSteep')
    expect(
      links?.toPlainText?.({
        text: [],
        props: { rows: [{ name: 'Docs', address: 'https://example.test/docs' }] },
      }),
    ).toBe('Docs https://example.test/docs')
  })
})

describe('the rows a page draws', () => {
  it('orders the page by position and leaves deleted blocks out', () => {
    const rows = designerRows([
      block({ id: 'b2', position: 'b', text: words('second') }),
      block({ id: 'b1', position: 'a', text: words('first') }),
      block({ id: 'gone', position: 'c', deletedAt: 5 }),
    ])
    expect(rows.map((row) => row.block.id)).toEqual(['b1', 'b2'])
  })

  it('draws children under their parent and never above it', () => {
    const rows = designerRows([
      block({ id: 'b1', position: 'a' }),
      block({ id: 'kid', position: 'a', parentId: 'b1' }),
      block({ id: 'b2', position: 'b' }),
    ])
    expect(rows.map((row) => [row.block.id, row.depth])).toEqual([
      ['b1', 0],
      ['kid', 1],
      ['b2', 0],
    ])
  })

  it('takes no room for a hidden block, and keeps its place in the tree', () => {
    const blocks = [
      ...page(),
      block({ id: 'b4', position: 'd', props: { hidden: true }, text: words('hidden') }),
    ]
    expect(designerRows(blocks).map((row) => row.block.id)).toEqual(['b1', 'b2', 'b3'])
    expect(topLevelBlocks(blocks).map((entry) => entry.id)).toEqual(['b1', 'b2', 'b3', 'b4'])
    expect(childBlocks(blocks, 'b1')).toEqual([])
  })

  it('offers no control when the page hides nothing, and counts them when it does', () => {
    expect(hiddenSummary(page())).toBeNull()
    const summary = hiddenSummary([
      ...page(),
      block({ id: 'b4', position: 'd', props: { hidden: true }, text: words('hidden one') }),
      block({ id: 'b5', position: 'e', props: { hidden: true }, text: words('hidden two') }),
    ])
    expect(summary?.count).toBe(2)
    expect(summary?.items.map((item) => item.firstLine)).toEqual(['hidden one', 'hidden two'])
  })

  it('pins one block and reports none when nothing is pinned', () => {
    expect(pinnedRow(page())).toBeNull()
    const pinned = pinnedRow([
      ...page(),
      block({ id: 'b4', position: 'd', props: { pinned: true } }),
    ])
    expect(pinned?.id).toBe('b4')
  })
})

describe('moving a block with an arrow press', () => {
  it('moves the middle block one place down and leaves the others alone', () => {
    const move = arrowMove(page(), 'b2', 'down')
    expect(move).not.toBeNull()
    expect(move?.index).toBe(2)
    expect(move?.parentId).toBeNull()
    expect(move?.position).toBeTruthy()
  })

  it('never wraps: the first block does not move up and the last does not move down', () => {
    expect(arrowMove(page(), 'b1', 'up')).toBeNull()
    expect(arrowMove(page(), 'b3', 'down')).toBeNull()
  })

  it('moves within the block its own siblings, never into another parent', () => {
    const blocks = [
      block({ id: 'p1', position: 'a' }),
      block({ id: 'k1', position: 'a', parentId: 'p1' }),
      block({ id: 'k2', position: 'b', parentId: 'p1' }),
      block({ id: 'p2', position: 'b' }),
    ]
    const move = arrowMove(blocks, 'k1', 'down')
    expect(move?.parentId).toBe('p1')
    expect(move?.index).toBe(1)
    // The child cannot move past the end of its own parent's children.
    expect(arrowMove(blocks, 'k2', 'down')).toBeNull()
  })

  it('answers nothing for a block that is not on the page', () => {
    expect(arrowMove(page(), 'missing', 'up')).toBeNull()
  })
})

describe('selecting and deleting several blocks', () => {
  it('a plain press selects one block and an extended press adds one', () => {
    const first = selectionFor({ ids: [] }, 'b1', { editable: true, extend: false })
    expect(first.ids).toEqual(['b1'])
    const both = selectionFor(first, 'b2', { editable: true, extend: true })
    expect(both.ids).toEqual(['b1', 'b2'])
  })

  it('a page the person cannot edit takes no selection at all', () => {
    const none = selectionFor({ ids: ['b1'] }, 'b2', { editable: false, extend: true })
    expect(none.ids).toEqual([])
  })

  it('keeps a locked block and removes the rest', () => {
    const blocks = [
      block({ id: 'b1', position: 'a' }),
      block({ id: 'b2', position: 'b', props: { locked: true } }),
      block({ id: 'b3', position: 'c' }),
    ]
    expect(deletePlan(blocks, ['b1', 'b2', 'b3'])).toEqual({
      remove: ['b1', 'b3'],
      stayed: ['b2'],
    })
  })

  it('ignores ids that are not on the page', () => {
    expect(deletePlan(page(), ['b1', 'nope'])).toEqual({ remove: ['b1'], stayed: [] })
  })
})

describe('reading each kind of props', () => {
  it('reads a counter that has never been stepped as zero with no label', () => {
    expect(counterProps({ props: {} })).toEqual({ value: 0, label: '', top: null })
  })

  it('reads a stored counter and clamps it into its own range', () => {
    expect(counterProps({ props: { value: 4, label: 'Laps', top: 9 } })).toEqual({
      value: 4,
      label: 'Laps',
      top: 9,
    })
    expect(counterProps({ props: { value: -3 } }).value).toBe(0)
    expect(counterProps({ props: { value: 500, top: 10 } }).value).toBe(10)
  })

  it('reads a steps block with no steps as one empty step, never none', () => {
    expect(stepsProps({ props: {} })).toEqual([{ text: '', done: false }])
    expect(stepsProps({ props: { steps: [] } })).toEqual([{ text: '', done: false }])
  })

  it('reads steps in their own order, keeping their done marks', () => {
    expect(
      stepsProps({
        props: {
          steps: [
            { text: 'one', done: true },
            { text: 'two', done: false },
          ],
        },
      }),
    ).toEqual([
      { text: 'one', done: true },
      { text: 'two', done: false },
    ])
  })

  it('reads a link list with no rows as one empty row', () => {
    expect(linkRowsProps({ props: {} })).toEqual([{ name: '', address: '' }])
  })

  it('keeps a link address exactly as the person typed it', () => {
    const rows = linkRowsProps({
      props: { rows: [{ name: 'Docs', address: '  https://example.test/a?b=1 ' }] },
    })
    expect(rows[0]?.address).toBe('  https://example.test/a?b=1 ')
  })

  it('reads a picture caption, and null when the person wrote none', () => {
    expect(captionOf({ props: { caption: '  A cat  ' } })).toBe('  A cat  ')
    expect(captionOf({ props: { caption: '   ' } })).toBeNull()
    expect(captionOf({ props: {} })).toBeNull()
  })

  it('collects the footnotes the page defines, in the order they were defined', () => {
    const blocks = [
      block({ id: 'b1', position: 'a', text: words('A claim[^1].') }),
      block({ id: 'b2', position: 'b', text: words('[^1]: The source.') }),
    ]
    expect(pageFootnotes(blocks).map((entry) => entry.label)).toEqual(['1'])
  })
})
