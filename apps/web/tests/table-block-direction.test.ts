/**
 * The table block's horizontal keys (BLK-398 to BLK-405): a cell of text runs its own direction
 * (`dir="auto"`), the columns run the page's direction, and an arrow leaves the cell only from the
 * edge the reader sees. Rendered to markup once so the surface and its per-cell direction are real.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { TableBlock, edgeMove } from '../src/components/pages/blocks/TableBlock'

const START = { atStart: true, atEnd: false }
const END = { atStart: false, atEnd: true }
const INSIDE = { atStart: false, atEnd: false }
const BOTH = { atStart: true, atEnd: true } // an empty cell: both edges are the same place

describe('a horizontal arrow leaves the cell from the edge the reader sees', () => {
  it('keeps left-to-right reading exactly as it was', () => {
    expect(edgeMove('ArrowRight', END, 'ltr', 'ltr')).toBe('right')
    expect(edgeMove('ArrowLeft', START, 'ltr', 'ltr')).toBe('left')
    expect(edgeMove('ArrowRight', START, 'ltr', 'ltr')).toBeNull()
    expect(edgeMove('ArrowLeft', END, 'ltr', 'ltr')).toBeNull()
    expect(edgeMove('ArrowRight', INSIDE, 'ltr', 'ltr')).toBeNull()
  })

  it('walks an Arabic table the way the columns run, from an Arabic cell', () => {
    // The caret's start is on the right of the cell, its end on the left. Left at the left edge
    // is the next column in the data, which is drawn to the left in an Arabic table.
    expect(edgeMove('ArrowLeft', END, 'rtl', 'rtl')).toBe('right')
    expect(edgeMove('ArrowRight', START, 'rtl', 'rtl')).toBe('left')
    // And the keys that would move the caret inside the text stay with the browser.
    expect(edgeMove('ArrowLeft', START, 'rtl', 'rtl')).toBeNull()
    expect(edgeMove('ArrowRight', END, 'rtl', 'rtl')).toBeNull()
  })

  it('takes the cell direction and the column direction separately', () => {
    // An English cell inside an Arabic table: the caret starts on the left, so Left at the start
    // leaves toward the column drawn to the left, which is the next column in the data.
    expect(edgeMove('ArrowLeft', START, 'ltr', 'rtl')).toBe('right')
    expect(edgeMove('ArrowRight', END, 'ltr', 'rtl')).toBe('left')
    // An Arabic cell inside an English table: the caret ends on the left, so Left at the end
    // leaves toward the previous column.
    expect(edgeMove('ArrowLeft', END, 'rtl', 'ltr')).toBe('left')
    expect(edgeMove('ArrowRight', START, 'rtl', 'ltr')).toBe('right')
  })

  it('lets both edges out of an empty cell', () => {
    expect(edgeMove('ArrowLeft', BOTH, 'ltr', 'ltr')).toBe('left')
    expect(edgeMove('ArrowRight', BOTH, 'ltr', 'ltr')).toBe('right')
    expect(edgeMove('ArrowLeft', BOTH, 'rtl', 'rtl')).toBe('right')
    expect(edgeMove('ArrowRight', BOTH, 'rtl', 'rtl')).toBe('left')
  })

  it('leaves vertical and unrelated keys to their own handlers', () => {
    for (const key of ['ArrowUp', 'ArrowDown', 'Tab', 'Enter', 'Home', 'End', 'a']) {
      expect(edgeMove(key, END, 'rtl', 'rtl'), key).toBeNull()
    }
  })
})

describe('the table block', () => {
  const t = createTranslator('en').t

  it('draws one auto-directed input per cell', () => {
    const html = renderToStaticMarkup(
      React.createElement(TableBlock, {
        props: {
          cells: [
            ['a', 'b'],
            ['c', 'd'],
          ],
          headerRow: true,
        },
        t,
        onChange: () => undefined,
      }),
    )
    expect(html).toContain('<table')
    expect(html.match(/dir="auto"/g)).toHaveLength(4)
    expect(html.match(/<td/g)).toHaveLength(4)
  })
})
