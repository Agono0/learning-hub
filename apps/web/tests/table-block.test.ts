/**
 * A table in a document (MTH-003): the header stays with the body inside its own scroll box, a
 * narrow screen offers the row-by-row view for a wide table, the copy controls are there, and a
 * large table says so.
 */
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { TableSurface, headerHash } from '@/ui/TableBlock'

const grid = {
  header: ['Name', 'Age', 'City', 'Note', 'Source'],
  rows: [
    ['Ann', '31', 'Cairo', 'a', 'x'],
    ['Bo', '4', 'Giza', 'b', 'y'],
  ],
}

const children = createElement(
  'tbody',
  null,
  createElement('tr', null, createElement('td', null, 'Ann')),
)

const render = (width: number, columns = grid.header.length, data = grid) =>
  renderToStaticMarkup(createElement(TableSurface, { grid: data, width, columns, children }))

describe('the table surface', () => {
  it('puts the table in a scroll box and offers both copies', () => {
    const html = render(1280)
    expect(html).toContain('table-scroll')
    expect(html).toContain('Copy as text')
    expect(html).toContain('Copy as CSV')
  })

  it('offers the row-by-row view on a phone for a five column table', () => {
    expect(render(360)).toContain('Show row by row')
  })

  it('does not offer it on a wide screen, or for a narrow table', () => {
    expect(render(1280)).not.toContain('Show row by row')
    expect(render(360, 3)).not.toContain('Show row by row')
  })

  it('marks a table past 50 rows or 12 columns as large', () => {
    const wide = { header: Array.from({ length: 13 }, (_, i) => `c${i}`), rows: [['x']] }
    expect(render(1280, 13, wide)).toContain('large table')
    expect(render(1280)).not.toContain('large table')
  })

  it('keys the remembered view off the header row', () => {
    expect(headerHash(['Name', 'Age'])).toBe(headerHash([' Name ', 'Age']))
    expect(headerHash(['Name', 'Age'])).not.toBe(headerHash(['Name', 'City']))
  })
})
