/**
 * The designer block types (DSG-13900 counter, DSG-14000 links, DSG-14300 date, DSG-15100 steps):
 * registered in the shared registry, read back from their own bodies, and carried through Markdown.
 *
 * The caption (DSG-15500) is deliberately not a block type: rule 1 says a caption belongs to its
 * picture block and is never stored as a separate text block, and the image spec already holds it.
 */
import { describe, expect, it } from 'vitest'
import {
  BUILTIN_SPECS,
  defaultRegistry,
  exportMarkdown,
  importMarkdown,
  parseProps,
  type Block,
  type BlockMap,
} from '../src/blocks'
import { COUNTER_MIN, parseCounter } from '../src/blocks/counter'
import { newLinkList } from '../src/blocks/link-list'
import { newSteps } from '../src/blocks/steps'

const NEW_TYPES = ['counter', 'links', 'date', 'steps'] as const

function block(type: string, props: Record<string, unknown>): Block {
  return {
    id: `b-${type}`,
    pageId: 'p',
    parentId: null,
    type,
    props,
    text: [],
    position: 'm',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }
}

function mapOf(...blocks: Block[]): BlockMap {
  return new Map(blocks.map((b) => [b.id, b]))
}

describe('the designer block types are registered', () => {
  it('publishes each one in the built-in specs and the shared registry', () => {
    for (const type of NEW_TYPES) {
      expect(BUILTIN_SPECS.some((spec) => spec.type === type)).toBe(true)
      expect(defaultRegistry.get(type)?.type).toBe(type)
    }
  })

  it('keeps them text-free and child-free, the way each spec describes them', () => {
    for (const type of NEW_TYPES) {
      const spec = defaultRegistry.get(type)!
      expect(spec.holdsText).toBe(false)
      expect(spec.allowsChildren).toBe(false)
      // Markdown has no syntax for these, so the exporter must carry them losslessly.
      expect(spec.markdown?.carrierOnly).toBe(true)
    }
  })

  it('does not add a caption block, because a caption belongs to its picture', () => {
    expect(BUILTIN_SPECS.some((spec) => spec.type === 'caption')).toBe(false)
    // The image spec is where the caption already lives.
    expect(defaultRegistry.get('image')?.holdsText).toBe(true)
  })
})

describe('their defaults come from the modules that own them', () => {
  it('a new counter starts at zero with no label, as parseCounter reads an empty body', () => {
    expect(defaultRegistry.get('counter')!.defaultProps).toEqual(parseCounter({}))
    expect(defaultRegistry.get('counter')!.defaultProps).toEqual({
      value: COUNTER_MIN,
      label: '',
      top: null,
    })
  })

  it('a new link list starts with one empty row', () => {
    expect(defaultRegistry.get('links')!.defaultProps).toEqual({ rows: newLinkList() })
  })

  it('a new steps block starts with one empty step', () => {
    expect(defaultRegistry.get('steps')!.defaultProps).toEqual({ steps: newSteps() })
  })

  it('a new date block holds no day, so the app never fills in today', () => {
    expect(defaultRegistry.get('date')!.defaultProps).toEqual({ day: null })
  })
})

describe('reading a stored body', () => {
  it('keeps a counter value, label and top', () => {
    const spec = defaultRegistry.get('counter')!
    expect(parseProps(spec, { value: 4, label: 'pages', top: 9 })).toEqual({
      value: 4,
      label: 'pages',
      top: 9,
      _v: 1,
    })
  })

  it('falls back to the defaults instead of refusing a bad body', () => {
    const counter = defaultRegistry.get('counter')!
    // Below the floor: the value field falls back, the rest of the body is kept.
    expect(parseProps(counter, { value: -3, label: 'kept' }).value).toBe(COUNTER_MIN)
    expect(parseProps(counter, { value: -3, label: 'kept' }).label).toBe('kept')
    // A body of the wrong shape reads as the defaults.
    expect(parseProps(counter, 'not a record').value).toBe(COUNTER_MIN)
    // A day that is not a day falls back to no day.
    expect(parseProps(defaultRegistry.get('date')!, { day: '2026-13-40' }).day).toBeNull()
    expect(parseProps(defaultRegistry.get('date')!, { day: '2026-03-01' }).day).toBe('2026-03-01')
    // Rows and steps that are not arrays read as the one empty row and the one empty step.
    expect(parseProps(defaultRegistry.get('links')!, { rows: 'x' }).rows).toEqual(newLinkList())
    expect(parseProps(defaultRegistry.get('steps')!, { steps: 7 }).steps).toEqual(newSteps())
  })
})

describe('Markdown carries them both ways', () => {
  it('writes a carrier for each and reads the type and body back', () => {
    const blocks = [
      block('counter', { value: 7, label: 'days', top: null }),
      block('links', { rows: [{ name: 'Docs', address: 'https://example.test' }] }),
      block('date', { day: '2026-03-01' }),
      block('steps', {
        steps: [
          { text: 'Wash', done: true },
          { text: 'Dry', done: false },
        ],
      }),
    ]
    const md = exportMarkdown(defaultRegistry, mapOf(...blocks))
    // The visible text of each block is a plain paragraph line; the body rides in the carrier.
    for (const word of ['7 days', 'Docs', '2026-03-01', 'Wash']) expect(md).toContain(word)

    let n = 0
    const { blocks: back, warnings } = importMarkdown(defaultRegistry, md, {
      pageId: 'p',
      newId: () => `n${++n}`,
      now: 1,
    })
    const byType = new Map([...back.values()].map((b) => [b.type, b]))
    for (const type of NEW_TYPES) expect(byType.get(type)?.type).toBe(type)
    expect(byType.get('counter')!.props.value).toBe(7)
    expect(byType.get('counter')!.props.label).toBe('days')
    expect(byType.get('links')!.props.rows).toEqual([
      { name: 'Docs', address: 'https://example.test' },
    ])
    expect(byType.get('date')!.props.day).toBe('2026-03-01')
    expect(byType.get('steps')!.props.steps).toEqual([
      { text: 'Wash', done: true },
      { text: 'Dry', done: false },
    ])
    expect(warnings).toEqual([])
  })

  it('gives each block plain text for search and labels', () => {
    expect(
      defaultRegistry.get('counter')!.toPlainText!({ text: [], props: { value: 3, label: 'x' } }),
    ).toBe('3 x')
    expect(
      defaultRegistry.get('links')!.toPlainText!({
        text: [],
        props: { rows: [{ name: '', address: 'https://a.test' }] },
      }),
    ).toBe('https://a.test')
    expect(
      defaultRegistry.get('date')!.toPlainText!({ text: [], props: { day: '2026-03-01' } }),
    ).toBe('2026-03-01')
    expect(
      defaultRegistry.get('steps')!.toPlainText!({
        text: [],
        props: {
          steps: [
            { text: 'One', done: false },
            { text: 'Two', done: false },
          ],
        },
      }),
    ).toBe('One Two')
  })
})
