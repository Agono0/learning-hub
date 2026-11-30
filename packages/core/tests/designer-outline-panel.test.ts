import { describe, expect, it } from 'vitest'
import {
  OUTLINE_MAX_DEPTH,
  hiddenUnder,
  outlineActive,
  outlineJump,
  outlinePanelView,
  pageOutline,
} from '../src/pages/outline-panel'
import { textToRuns } from '../src/blocks/text'
import type { Block } from '../src/blocks/tree'

function block(id: string, type: string, text: string, props: Record<string, unknown> = {}): Block {
  return {
    id,
    pageId: 'page-1',
    parentId: null,
    type,
    props,
    text: textToRuns(text),
    position: id,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }
}

const page = () => [
  block('h1', 'heading', 'The river', { level: 1 }),
  block('p1', 'paragraph', 'Some plain words'),
  block('h2', 'heading', 'Its banks', { level: 2 }),
  block('h3', 'heading', 'The far side', { level: 5 }),
]

describe('an outline of a page headings (DSG-14500)', () => {
  it('lists the headings in page order and nothing else', () => {
    const lines = pageOutline(page())
    expect(lines.map((line) => line.id)).toEqual(['h1', 'h2', 'h3'])
    expect(lines.map((line) => line.text)).toEqual(['The river', 'Its banks', 'The far side'])
  })

  it('shows a heading depth and holds a deeper one at the deepest level', () => {
    const lines = pageOutline(page())
    expect(lines[1].depth).toBe(2)
    expect(lines[2].depth).toBe(OUTLINE_MAX_DEPTH)
    expect(lines[2].clamped).toBe(true)
  })

  it('never invents a heading from a plain block', () => {
    expect(pageOutline([block('p', 'paragraph', 'Not a heading')])).toEqual([])
  })

  it('shows a panel for a page with one heading and none at all without headings', () => {
    expect(outlinePanelView({ blocks: [block('h', 'heading', 'Only', { level: 1 })] }).shown).toBe(
      true,
    )
    expect(outlinePanelView({ blocks: [block('p', 'paragraph', 'Words')] }).shown).toBe(false)
    expect(outlinePanelView({ blocks: [] }).notice).toBeNull()
  })

  it('is never printed and never counts its lines', () => {
    const view = outlinePanelView({ blocks: page(), surface: 'print' })
    expect(view.shown).toBe(false)
    expect(view.printed).toBe(false)
    expect(view.counted).toBe(false)
  })

  it('never lists a heading the person hid', () => {
    const hidden = block('h', 'heading', 'Gone', { level: 1, hidden: true })
    expect(pageOutline([hidden])).toEqual([])
  })
})

describe('a line of the outline pressed (DSG-14501)', () => {
  it('lands on the heading the person pressed', () => {
    const lines = pageOutline(page())
    expect(outlineJump(lines, 'h2')).toBe('h2')
  })

  it('does nothing when the heading is gone rather than dropping the reader at the top', () => {
    expect(outlineJump(pageOutline(page()), 'deleted')).toBeNull()
  })

  it('marks one line only', () => {
    const lines = pageOutline(page())
    expect(outlineActive(lines, 'h1')).toBe('h1')
    expect(outlineActive(lines, null)).toBeNull()
    expect(outlineActive(lines, 'gone')).toBeNull()
  })
})

describe('an outline of a page with many headings (DSG-14503)', () => {
  it('lists every heading and never cuts the list short', () => {
    const many = Array.from({ length: 40 }, (_, index) =>
      block(`h${index}`, 'heading', `Part ${index}`, { level: 1 }),
    )
    expect(pageOutline(many)).toHaveLength(40)
  })

  it('hides only the deeper lines under a collapsed one', () => {
    const lines = pageOutline(page())
    expect(hiddenUnder(lines, 0)).toEqual(['h2', 'h3'])
    expect(hiddenUnder(lines, 1)).toEqual(['h3'])
    expect(hiddenUnder(lines, 2)).toEqual([])
  })
})
